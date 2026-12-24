<?php

use App\Enums\EstadoCita;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->actingAs($this->odontologo->user);
});

function rutasDeLaAgenda(int $cita): array
{
    return [
        ['get', route('agenda')],
        ['get', route('agenda.semana')],
        ['get', route('agenda.agendar')],
        ['post', route('agenda.pacientes'), ['busca' => 'ana']],
        ['post', route('agenda.citas.anotar')],
        ['get', route('agenda', ['cita' => $cita]), [], 404],
        ['get', route('agenda.citas.elegir', $cita), [], 404],
        ['put', route('agenda.citas.mover', $cita), ['dia' => '2027-03-02', 'hora' => '11:00'], 404],
        ['post', route('agenda.citas.cancelar', $cita), [], 404],
        ['post', route('agenda.citas.marcar', $cita), ['estado' => 'atendida'], 404],
    ];
}

test('el día trae horario, bloqueos y citas en minutos', function () {
    $cita = Cita::factory()->para($this->odontologo, '2027-03-02 09:00', 60)->create();
    Cita::factory()->para($this->odontologo, '2027-03-02 10:30')->create(['estado' => EstadoCita::Cancelada]);
    Bloqueo::forceCreate(['odontologo_id' => $this->odontologo->id, 'inicio' => enBolivia('2027-03-02 15:00'), 'fin' => enBolivia('2027-03-02 16:00'), 'motivo' => 'Curso']);

    $this->get(route('agenda', ['dia' => '2027-03-02']))->assertInertia(fn (Pagina $pagina) => $pagina
        ->component('agenda')
        ->where('ahora', ['fecha' => '2027-03-01', 'minuto' => 600])
        ->where('dia.fecha', '2027-03-02')
        ->where('dia.tramos', [['inicio' => 480, 'fin' => 720], ['inicio' => 840, 'fin' => 1200]])
        ->where('dia.bloqueos.0.inicio', 900)
        ->where('dia.bloqueos.0.motivo', 'Curso')
        ->has('dia.citas', 1)
        ->where('dia.citas.0.id', $cita->id)
        ->where('dia.citas.0.inicio', 540)
        ->where('dia.citas.0.fin', 600)
        ->has('dia.canceladas', 1)
        ->where('proximas.0.id', $cita->id));
});

test('primero va la cita en curso y después la que sigue', function () {
    $sigue = Cita::factory()->para($this->odontologo, '2027-03-01 11:00')->create();
    $actual = Cita::factory()->para($this->odontologo, '2027-03-01 09:30', 60)->create();
    Cita::factory()->para($this->odontologo, '2027-03-01 09:00')->create();

    $this->get(route('agenda'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('proximas.0.id', $actual->id)
        ->where('proximas.1.id', $sigue->id)
        ->where('sinMarcar.total', 1));
});

test('el día abre en la cita que sigue, o en la última', function () {
    Cita::factory()->para($this->odontologo, '2027-03-01 09:00')->create();
    $sigue = Cita::factory()->para($this->odontologo, '2027-03-01 11:00')->create();
    Cita::factory()->para($this->odontologo, '2027-03-01 15:00')->create();
    $ultima = Cita::factory()->para($this->odontologo, '2027-02-26 15:00')->create();
    Cita::factory()->para($this->odontologo, '2027-02-26 09:00')->create();

    $this->get(route('agenda'))->assertInertia(fn (Pagina $pagina) => $pagina->where('cita.id', $sigue->id));
    $this->get(route('agenda', ['dia' => '2027-02-26']))->assertInertia(fn (Pagina $pagina) => $pagina->where('cita.id', $ultima->id));
});

test('al marcar se vuelve a la misma cita', function () {
    $cita = Cita::factory()->para($this->odontologo, '2027-03-01 09:00')->create();

    $this->post(route('agenda.citas.marcar', $cita->id), ['estado' => 'atendida'])
        ->assertRedirect(route('agenda', ['dia' => '2027-03-01', 'cita' => $cita->id]));
});

test('una fecha inválida abre hoy', function (string $dia) {
    $this->get('/agenda?dia='.$dia)->assertOk()->assertInertia(fn (Pagina $pagina) => $pagina->where('dia.fecha', '2027-03-01'));
})->with(['2027-02-30', 'ayer', '1800-01-01']);

test('las citas dentro de un bloqueo o fuera del horario quedan por resolver', function () {
    $bloqueada = Cita::factory()->para($this->odontologo, '2027-03-02 09:00')->create();
    $sinHorario = Cita::factory()->para($this->odontologo, '2027-03-03 19:30')->create();
    Cita::factory()->para($this->odontologo, '2027-03-04 09:00')->create();
    $this->get(route('agenda'))->assertInertia(fn (Pagina $pagina) => $pagina->where('porResolver.total', 0));

    Bloqueo::forceCreate(['odontologo_id' => $this->odontologo->id, 'inicio' => enBolivia('2027-03-02 00:00'), 'fin' => enBolivia('2027-03-03 00:00')]);
    $this->odontologo->horarios()->where('dia', 3)->where('hasta', '20:00')->update(['hasta' => '19:00']);

    $this->get(route('agenda', ['dia' => '2027-03-02']))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('porResolver.total', 2)
        ->where('porResolver.citas.0.id', $bloqueada->id)
        ->where('porResolver.citas.1.id', $sinHorario->id)
        ->where('dia.citas.0.porResolver', true));
});

test('la cita abierta dice quién la reservó y qué se puede hacer', function () {
    $user = User::factory()->paciente()->create();
    $cita = Cita::factory()->para($this->odontologo, '2027-03-02 09:00')->create(['creada_por' => $user->id, 'paciente_id' => $user->titular->id]);

    $this->get(route('agenda', ['cita' => $cita->id]))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('cita.reservadaPor', 'El paciente, con su cuenta')
        ->where('cita.sePuedeCambiar', true)
        ->where('cita.sePuedeMarcar', false)
        ->where('cita.whatsapp', fn (string $enlace) => str_starts_with($enlace, 'https://wa.me/59100000000?text=Hola')));

    $this->travelTo(enBolivia('2027-03-02 09:00'));
    $this->get(route('agenda', ['cita' => $cita->id]))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('cita.sePuedeCambiar', false)
        ->where('cita.sePuedeMarcar', true));
});

test('la cantidad de consultas no crece con las citas', function (string $ruta) {
    $contar = function () use ($ruta): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->get(route($ruta, ['dia' => '2027-03-03']))->assertOk();
        DB::disableQueryLog();

        return count(DB::getQueryLog());
    };
    $servicio = Servicio::factory()->create();
    $crear = function (int $desde, int $cuantas) use ($servicio): void {
        $inicio = enBolivia('2027-03-01 11:00')->utc();
        $ahora = now();
        $fichas = Paciente::factory()->count(5)->create()->modelKeys();
        Cita::insert(array_map(fn (int $i): array => [
            'paciente_id' => $fichas[$i % 5],
            'odontologo_id' => $this->odontologo->id,
            'servicio_id' => $servicio->id,
            'inicio' => $inicio->addMinutes($i * 5)->format('Y-m-d H:i:sP'),
            'fin' => $inicio->addMinutes($i * 5 + 5)->format('Y-m-d H:i:sP'),
            'estado' => 'reservada',
            'created_at' => $ahora,
            'updated_at' => $ahora,
        ], range($desde, $desde + $cuantas - 1)));
    };

    $crear(500, 10);
    $contar();
    $con10 = $contar();
    $crear(510, 990);

    expect($contar())->toBe($con10)->toBeLessThan(20);
})->with(['agenda', 'agenda.semana']);

test('solo entra el odontólogo', function (string $rol) {
    $cita = Cita::factory()->para($this->odontologo, '2027-03-02 09:00')->create();
    $fabrica = User::factory()->{$rol}();
    $this->actingAs(($rol === 'administrador' ? $fabrica->withTwoFactor() : $fabrica)->create());

    foreach (rutasDeLaAgenda($cita->id) as $pedido) {
        [$metodo, $ruta] = $pedido;
        $this->{$metodo}($ruta, ...($metodo === 'get' ? [] : [$pedido[2] ?? []]))->assertForbidden();
    }
})->with(['paciente', 'administrador']);

test('la cita de otro odontólogo no existe', function () {
    $cita = Cita::factory()->para(User::factory()->odontologo()->create()->odontologo, '2027-03-02 09:00')->create();

    $this->get(route('agenda', ['dia' => '2027-03-02']))->assertInertia(fn (Pagina $pagina) => $pagina
        ->has('dia.citas', 0)->has('proximas', 0));

    foreach (array_filter(rutasDeLaAgenda($cita->id), fn (array $r): bool => isset($r[3])) as [$metodo, $ruta, $datos]) {
        $this->{$metodo}($ruta, ...($metodo === 'get' ? [] : [$datos]))->assertNotFound();
    }

    expect($cita->refresh()->estado)->toBe(EstadoCita::Reservada);
});

test('sin ingresar no se ve la agenda', function () {
    auth()->logout();
    $this->get(route('agenda'))->assertRedirect(route('login'));
});

test('buscar pacientes por nombre o teléfono', function () {
    Paciente::factory()->create(['nombre' => 'José Núñez', 'telefono' => '+59100000123']);
    Paciente::factory()->count(12)->create(['nombre' => 'Marta Vaca']);
    $buscar = fn (string $busca) => $this->postJson(route('agenda.pacientes'), ['busca' => $busca]);

    $buscar('j')->assertUnprocessable();
    $buscar('nunez jos')->assertJsonCount(1, 'fichas')->assertJsonPath('fichas.0.nombre', 'José Núñez');
    $buscar('0000 123')->assertJsonCount(1, 'fichas');
    $buscar('marta')->assertJsonCount(10, 'fichas');
    $buscar('%%')->assertJsonCount(0, 'fichas');
    $this->getJson('/agenda/pacientes?busca=marta')->assertMethodNotAllowed();

    foreach (range(1, 60) as $i) {
        $ultima = $buscar('marta');
    }

    $ultima->assertTooManyRequests();
});
