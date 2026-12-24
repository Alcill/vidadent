<?php

use App\Enums\EstadoCita;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Notifications\CitaCancelada;
use App\Notifications\CitaMovida;
use App\Services\AvisosDeCita;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['nombre' => 'Curación', 'duracion_minutos' => 60]);
    $this->paciente = Paciente::factory()->create(['correo' => 'persona@example.com']);
    $this->cita = Cita::factory()->para($this->odontologo, '2027-03-02 09:00', 60)->create([
        'servicio_id' => $this->servicio->id,
        'paciente_id' => $this->paciente->id,
    ]);
    $this->actingAs($this->odontologo->user);
    Notification::fake();
});

function moverA(string $dia, string $hora)
{
    return test()->from(route('agenda'))->put(route('agenda.citas.mover', test()->cita), ['dia' => $dia, 'hora' => $hora]);
}

test('se mueve a una hora libre', function (string $dia, string $hora) {
    Cita::factory()->para($this->odontologo, '2027-03-02 11:00')->create();

    moverA($dia, $hora)->assertSessionHasNoErrors()->assertRedirect(route('agenda', ['dia' => $dia, 'cita' => $this->cita->id]));

    $this->cita->refresh();
    expect($this->cita->inicio->equalTo(enBolivia("{$dia} {$hora}")))->toBeTrue()
        ->and($this->cita->minutos())->toBe(60);
})->with([
    'media hora corrida, sobre sí misma' => ['2027-03-02', '09:30'],
    'un hueco justo' => ['2027-03-02', '10:00'],
    'para hoy' => ['2027-03-01', '10:30'],
    'más allá de los 60 días' => ['2027-06-01', '08:00'],
]);

test('no se mueve a donde no entra', function (string $dia, string $hora, string $mensaje) {
    Cita::factory()->para($this->odontologo, '2027-03-02 11:00')->create();
    Bloqueo::forceCreate(['odontologo_id' => $this->odontologo->id, 'inicio' => enBolivia('2027-03-03 00:00'), 'fin' => enBolivia('2027-03-04 00:00')]);

    moverA($dia, $hora)->assertSessionHasErrors(['hora' => $mensaje]);

    expect($this->cita->refresh()->inicio->equalTo(enBolivia('2027-03-02 09:00')))->toBeTrue()
        ->and(HistorialCita::count())->toBe(0);
    Notification::assertNothingSent();
})->with([
    'un hueco que no alcanza' => ['2027-03-02', '10:30', 'Esa hora se acaba de ocupar.'],
    'cruza el mediodía' => ['2027-03-04', '11:30', 'Esa hora no está disponible.'],
    'un bloqueo' => ['2027-03-03', '09:00', 'Esa hora no está disponible.'],
    'el pasado' => ['2027-03-01', '09:00', 'Esa hora no está disponible.'],
    'fuera del horario' => ['2027-03-04', '19:30', 'Esa hora no está disponible.'],
    'un domingo' => ['2027-03-07', '09:00', 'Esa hora no está disponible.'],
    'fuera de los 30 minutos' => ['2027-03-04', '09:10', 'Esa hora no está disponible.'],
    'la misma hora' => ['2027-03-02', '09:00', 'La cita ya está a esa hora.'],
]);

test('conserva su duración aunque el servicio cambie o se apague', function () {
    $this->servicio->update(['duracion_minutos' => 90, 'activo' => false]);

    $this->get(route('agenda.citas.elegir', [$this->cita, 'dia' => '2027-03-02', 'paso' => 'horas']))
        ->assertInertia(fn (Pagina $pagina) => $pagina->component('agendar')->where('cita.id', $this->cita->id)->where('horas', [
            '08:00', '08:30', '09:30', '10:00', '10:30', '11:00',
            '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00',
        ]));
    moverA('2027-03-02', '11:00')->assertSessionHasNoErrors();

    expect($this->cita->refresh()->minutos())->toBe(60);
});

test('el historial guarda el antes y el después, y lo cuenta en una frase', function () {
    moverA('2027-03-04', '15:00');

    $paso = HistorialCita::sole();
    expect($paso->accion)->toBe('movida')
        ->and($paso->antes['inicio'])->toContain('2027-03-02')
        ->and($paso->despues['inicio'])->toContain('2027-03-04');

    $this->get(route('agenda', ['cita' => $this->cita->id]))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('cita.historial.0.frase', 'La movió el odontólogo, de martes 2 09:00 a jueves 4 15:00'));
});

test('una cita que ya empezó o está cancelada no se mueve ni se cancela', function () {
    $this->travelTo(enBolivia('2027-03-02 09:00'));
    moverA('2027-03-02', '15:00')->assertSessionHasErrors(['hora' => 'Esa cita ya empezó. No se puede mover.']);
    $this->post(route('agenda.citas.cancelar', $this->cita))->assertSessionHasErrors('cancelar');

    $this->cita->forceFill(['estado' => EstadoCita::Cancelada])->save();
    moverA('2027-03-02', '15:00')->assertSessionHasErrors(['hora' => 'Esa cita ya estaba cancelada.']);
});

test('el odontólogo cancela con menos de 24 horas y el paciente no', function () {
    $this->travelTo(enBolivia('2027-03-02 08:30'));
    $enlace = AvisosDeCita::enlace($this->cita);
    $this->post($this->get($enlace)->inertiaProps()['cancelar'])->assertSessionHas('error');
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Reservada);

    $this->post(route('agenda.citas.cancelar', $this->cita))->assertSessionHasNoErrors()
        ->assertSessionHas('avisar', fn (array $avisar): bool => $avisar['correo'] && $avisar['cambio'] === 'cancelada');
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Cancelada);
    Notification::assertSentOnDemandTimes(CitaCancelada::class, 1);
});

test('al mover avisa por correo solo si hay uno comprobado', function () {
    moverA('2027-03-04', '15:00')->assertSessionHas('avisar', fn (array $avisar): bool => $avisar['correo']);
    Notification::assertSentOnDemand(CitaMovida::class, fn ($aviso, $canales, $destino): bool => $destino->routes['mail'] === 'persona@example.com');

    $this->paciente->forceFill(['correo' => null])->save();
    moverA('2027-03-04', '16:00')->assertSessionHas('avisar', fn (array $avisar): bool => ! $avisar['correo']
        && ! $avisar['tieneCorreo']
        && str_contains(rawurldecode($avisar['whatsapp']), 'Ahora es el jueves 4 de marzo, a las 16:00'));
    Notification::assertSentOnDemandTimes(CitaMovida::class, 1);
});

test('si el correo falla el cambio queda y ofrece WhatsApp', function () {
    Notification::shouldReceive('route')->andThrow(new RuntimeException('Sin correo'));

    moverA('2027-03-04', '15:00')->assertSessionHas('avisar', fn (array $avisar): bool => ! $avisar['correo'] && $avisar['tieneCorreo']);
    expect($this->cita->refresh()->inicio->equalTo(enBolivia('2027-03-04 15:00')))->toBeTrue();

    $this->post(route('agenda.citas.cancelar', $this->cita))->assertSessionHas('avisar', fn (array $avisar): bool => ! $avisar['correo']);
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Cancelada);
});

test('el enlace del correo sigue a la cita', function (string $dia, string $hora, string $sirve, string $vencido) {
    $enlace = AvisosDeCita::enlace($this->cita);
    moverA($dia, $hora)->assertSessionHasNoErrors();
    auth()->logout();

    $this->travelTo(enBolivia($sirve));
    $this->get($enlace)->assertOk()->assertInertia(fn (Pagina $pagina) => $pagina->where('cita.hora', $hora));
    $this->travelTo(enBolivia($vencido));
    $this->get($enlace)->assertForbidden();
})->with([
    'se atrasa' => ['2027-03-05', '15:00', '2027-03-05 14:59', '2027-03-05 15:01'],
    'se adelanta' => ['2027-03-01', '15:00', '2027-03-01 14:59', '2027-03-01 15:01'],
]);

test('se marca desde la hora de inicio y se puede corregir', function () {
    $marcar = fn (string $estado) => $this->post(route('agenda.citas.marcar', $this->cita), ['estado' => $estado]);

    $this->travelTo(enBolivia('2027-03-02 08:59'));
    $marcar('atendida')->assertSessionHasErrors(['marcar' => 'Esa cita todavía no empieza.']);

    $this->travelTo(enBolivia('2027-03-02 09:00'));
    $marcar('atendida')->assertSessionHasNoErrors();
    $marcar('atendida')->assertSessionHasNoErrors();
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Atendida);

    $marcar('no_asistio')->assertSessionHasNoErrors();
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::NoAsistio)
        ->and(HistorialCita::orderBy('id')->pluck('accion')->all())->toBe(['atendida', 'no_asistio']);

    $marcar('reservada')->assertSessionHasErrors('estado');
    $marcar('cancelada')->assertSessionHasErrors('estado');

    $this->cita->forceFill(['estado' => EstadoCita::Cancelada])->save();
    $marcar('atendida')->assertSessionHasErrors('marcar');
});
