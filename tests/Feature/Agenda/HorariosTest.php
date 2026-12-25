<?php

use App\Enums\EstadoCita;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-01-04 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->actingAs($this->odontologo->user);
});

function soloLunes(string $desde = '08:00', string $hasta = '12:00'): array
{
    return [['dia' => 1, 'desde' => $desde, 'hasta' => $hasta]];
}

test('muestra la semana y los bloqueos próximos', function () {
    $this->odontologo->bloqueos()->create(['inicio' => enBolivia('2027-01-01 00:00'), 'fin' => enBolivia('2027-01-02 00:00')]);
    $this->odontologo->bloqueos()->create(['inicio' => enBolivia('2027-01-11 00:00'), 'fin' => enBolivia('2027-01-14 00:00'), 'motivo' => 'Vacaciones']);
    $this->odontologo->bloqueos()->create(['inicio' => enBolivia('2027-01-05 15:00'), 'fin' => enBolivia('2027-01-05 16:30')]);

    $this->get(route('horarios'))->assertOk()->assertInertia(fn ($pagina) => $pagina
        ->component('horarios')
        ->has('tramos', 11)
        ->where('tramos.0', ['dia' => 1, 'desde' => '08:00', 'hasta' => '12:00']));
    $this->get(route('bloqueos'))->assertOk()->assertInertia(fn ($pagina) => $pagina
        ->component('bloqueos')
        ->has('bloqueos', 2)
        ->where('bloqueos.0.cuando', 'martes 5 de enero de 2027, de 15:00 a 16:30')
        ->where('bloqueos.1.cuando', 'Del lunes 11 de enero de 2027 al miércoles 13 de enero de 2027'));
});

test('guarda la semana completa, con días cerrados', function () {
    $this->put(route('horarios.guardar'), ['tramos' => [
        ['dia' => 2, 'desde' => '09:00', 'hasta' => '12:30'],
        ['dia' => 2, 'desde' => '15:00', 'hasta' => '18:00'],
    ]])->assertRedirect(route('horarios'))->assertSessionHas('status');

    expect($this->odontologo->horarios()->orderBy('desde')->pluck('hasta', 'desde')->all())
        ->toBe(['09:00:00' => '12:30:00', '15:00:00' => '18:00:00']);

    $this->put(route('horarios.guardar'), ['tramos' => []])->assertSessionHasNoErrors();
    expect($this->odontologo->horarios()->count())->toBe(0);
});

test('explica el error en su día y no guarda nada', function (array $tramos, string $campo) {
    $this->put(route('horarios.guardar'), ['tramos' => $tramos])->assertSessionHasErrors($campo);

    expect($this->odontologo->horarios()->count())->toBe(11);
})->with([
    'al revés' => [soloLunes('12:00', '08:00'), 'dia_1'],
    'se cruzan' => [[...soloLunes(), ...soloLunes('11:30', '13:00')], 'dia_1'],
    'uno dentro de otro' => [[...soloLunes('08:00', '18:00'), ...soloLunes('09:00', '10:00'), ...soloLunes('17:00', '19:00')], 'dia_1'],
    'minutos raros' => [soloLunes('08:15'), 'tramos.0.desde'],
    'día inexistente' => [[['dia' => 8, 'desde' => '08:00', 'hasta' => '09:00']], 'tramos.0.dia'],
    'sin forma' => [['texto'], 'tramos.0'],
]);

test('un horario que deja citas afuera pide confirmar', function () {
    $paciente = Paciente::factory()->create(['nombre' => 'Persona de Prueba']);
    $dentro = Cita::factory()->para($this->odontologo, '2027-01-11 09:00')->create();
    $fuera = Cita::factory()->para($this->odontologo, '2027-01-12 09:00', 60)->create(['paciente_id' => $paciente->id]);
    Cita::factory()->para($this->odontologo, '2027-01-13 09:00')->create(['estado' => EstadoCita::Cancelada]);
    Cita::factory()->para($this->odontologo, '2026-12-29 09:00')->create();

    $this->put(route('horarios.guardar'), ['tramos' => soloLunes()])->assertRedirect(route('horarios'))->assertSessionMissing('status');
    expect($this->odontologo->horarios()->count())->toBe(11);

    $this->get(route('horarios'))->assertInertia(fn ($pagina) => $pagina
        ->has('choque.citas', 1)
        ->where('choque.citas.0.id', $fuera->id)
        ->where('choque.citas.0.paciente', 'Persona de Prueba')
        ->where('choque.citas.0.servicio', $fuera->servicio->nombre)
        ->where('choque.citas.0.cuando', 'martes 12 de enero de 2027, de 09:00 a 10:00'));

    $nueva = Cita::factory()->para($this->odontologo, '2027-01-14 09:00')->create();
    $this->put(route('horarios.guardar'), ['tramos' => soloLunes(), 'confirmadas' => [$fuera->id]])->assertSessionHas('choque');
    expect($this->odontologo->horarios()->count())->toBe(11);

    $this->put(route('horarios.guardar'), ['tramos' => soloLunes(), 'confirmadas' => [$fuera->id, $nueva->id]])
        ->assertSessionHas('status')->assertSessionMissing('choque');

    expect($this->odontologo->horarios()->count())->toBe(1)
        ->and(Cita::whereKey([$dentro->id, $fuera->id, $nueva->id])->where('estado', EstadoCita::Reservada)->count())->toBe(3);
});

test('crea bloqueos por horas, por un día y por varios', function (array $datos, string $inicio, string $fin) {
    $this->post(route('bloqueos.crear'), [...$datos, 'motivo' => ' Feriado '])->assertSessionHasNoErrors()->assertSessionHas('status');

    $bloqueo = Bloqueo::sole();
    expect($bloqueo->inicio->equalTo(enBolivia($inicio)))->toBeTrue()
        ->and($bloqueo->fin->equalTo(enBolivia($fin)))->toBeTrue()
        ->and($bloqueo->motivo)->toBe('Feriado');
})->with([
    [['tipo' => 'horas', 'fecha' => '2027-01-05', 'desde' => '08:00', 'hasta' => '10:30'], '2027-01-05 08:00', '2027-01-05 10:30'],
    [['tipo' => 'dia', 'fecha' => '2027-01-05'], '2027-01-05 00:00', '2027-01-06 00:00'],
    [['tipo' => 'dias', 'fecha' => '2027-01-05', 'ultima_fecha' => '2027-01-07'], '2027-01-05 00:00', '2027-01-08 00:00'],
]);

test('el calendario recibe el primer y el último día', function (array $horas, array $esperado) {
    [$inicio, $fin] = $horas;
    $this->odontologo->bloqueos()->create(['inicio' => enBolivia($inicio), 'fin' => enBolivia($fin)]);

    $this->get(route('bloqueos'))->assertInertia(fn ($pagina) => $pagina
        ->where('bloqueos.0.primero', $esperado[0])->where('bloqueos.0.ultimo', $esperado[1])->where('bloqueos.0.horas', $esperado[2]));
})->with([
    'un día' => [['2030-03-15 00:00', '2030-03-16 00:00'], ['2030-03-15', '2030-03-15', null]],
    'cruza de año' => [['2030-12-30 00:00', '2031-01-03 00:00'], ['2030-12-30', '2031-01-02', null]],
    'unas horas' => [['2030-03-15 15:00', '2030-03-15 17:00'], ['2030-03-15', '2030-03-15', ['15:00', '17:00']]],
    'hasta la medianoche' => [['2030-03-15 20:00', '2030-03-16 00:00'], ['2030-03-15', '2030-03-15', ['20:00', '00:00']]],
]);

test('las consultas de bloqueos no crecen', function () {
    $contar = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->get(route('bloqueos'))->assertOk();

        return count(DB::getQueryLog());
    };
    $crear = fn (int $dia) => $this->odontologo->bloqueos()->create([
        'inicio' => enBolivia('2030-03-01 00:00')->addDays($dia), 'fin' => enBolivia('2030-03-02 00:00')->addDays($dia),
    ]);

    $crear(0);
    $contar();
    $antes = $contar();
    collect(range(1, 20))->each($crear);
    expect($contar())->toBe($antes);
});

test('rechaza bloqueos inválidos', function (array $datos, string $campo) {
    $this->post(route('bloqueos.crear'), $datos)->assertSessionHasErrors($campo);

    expect(Bloqueo::count())->toBe(0);
})->with([
    [['tipo' => 'otro', 'fecha' => '2027-01-05'], 'tipo'],
    [['tipo' => 'dia', 'fecha' => '2027-01-03'], 'fecha'],
    [['tipo' => 'dia', 'fecha' => 'mañana'], 'fecha'],
    [['tipo' => 'dias', 'fecha' => '2027-01-07', 'ultima_fecha' => '2027-01-05'], 'ultima_fecha'],
    [['tipo' => 'horas', 'fecha' => '2027-01-05', 'desde' => '10:00', 'hasta' => '10:00'], 'hasta'],
    [['tipo' => 'horas', 'fecha' => '2027-01-04', 'desde' => '08:00', 'hasta' => '09:00'], 'hasta'],
    [['tipo' => 'horas', 'fecha' => '2027-01-05'], 'desde'],
]);

test('un bloqueo sobre citas pide confirmar y la cita sigue en pie', function () {
    $cita = Cita::factory()->para($this->odontologo, '2027-01-05 09:30', 60)->create();
    $pegada = Cita::factory()->para($this->odontologo, '2027-01-05 08:00', 60)->create();
    $datos = ['tipo' => 'horas', 'fecha' => '2027-01-05', 'desde' => '09:00', 'hasta' => '10:00'];

    $this->post(route('bloqueos.crear'), $datos)->assertSessionHas('choque');
    expect(session('choque.citas'))->toHaveCount(1)->and(session('choque.citas.0.id'))->toBe($cita->id)
        ->and(Bloqueo::count())->toBe(0);

    $this->post(route('bloqueos.crear'), [...$datos, 'confirmadas' => [$pegada->id]])->assertSessionHas('choque');
    expect(Bloqueo::count())->toBe(0);

    $this->post(route('bloqueos.crear'), [...$datos, 'confirmadas' => [$cita->id]])->assertSessionHas('status');
    expect(Bloqueo::count())->toBe(1)->and($cita->fresh()->estado)->toBe(EstadoCita::Reservada);
});

test('cada odontólogo quita solo sus bloqueos', function () {
    $tiempos = ['inicio' => enBolivia('2027-01-05 08:00'), 'fin' => enBolivia('2027-01-05 09:00')];
    $propio = $this->odontologo->bloqueos()->create($tiempos);
    $ajeno = odontologoConHorario()->bloqueos()->create($tiempos);

    $this->delete(route('bloqueos.quitar', $ajeno))->assertForbidden();
    $this->delete(route('bloqueos.quitar', $propio))->assertRedirect(route('bloqueos'));

    expect(Bloqueo::pluck('id')->all())->toBe([$ajeno->id]);
});

test('cada odontólogo ve y cambia solo su horario', function () {
    $colega = odontologoConHorario();
    $colega->bloqueos()->create(['inicio' => enBolivia('2027-01-05 08:00'), 'fin' => enBolivia('2027-01-05 09:00')]);

    $this->get(route('bloqueos'))->assertInertia(fn ($pagina) => $pagina->has('bloqueos', 0));
    $this->put(route('horarios.guardar'), ['tramos' => soloLunes(), 'odontologo_id' => $colega->id]);

    expect($colega->horarios()->count())->toBe(11)->and($this->odontologo->horarios()->count())->toBe(1);
});

test('el paciente y el administrador reciben 403', function (string $rol) {
    $bloqueo = $this->odontologo->bloqueos()->create(['inicio' => enBolivia('2027-01-05 08:00'), 'fin' => enBolivia('2027-01-05 09:00')]);
    $fabrica = $rol === 'administrador' ? User::factory()->administrador()->withTwoFactor() : User::factory()->paciente();
    $this->actingAs($fabrica->create());

    $this->get(route('horarios'))->assertForbidden();
    $this->get(route('bloqueos'))->assertForbidden();
    $this->put(route('horarios.guardar'), ['tramos' => []])->assertForbidden();
    $this->post(route('bloqueos.crear'), ['tipo' => 'dia', 'fecha' => '2027-01-05'])->assertForbidden();
    $this->delete(route('bloqueos.quitar', $bloqueo))->assertForbidden();

    expect(Bloqueo::count())->toBe(1)->and($this->odontologo->horarios()->count())->toBe(11);
})->with(['paciente', 'administrador']);
