<?php

use App\Enums\EstadoAviso;
use App\Enums\EstadoCita;
use App\Enums\TipoAviso;
use App\Jobs\EnviarAviso;
use App\Models\Aviso;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Notifications\CitaDelPaciente;
use App\Services\AvisosDeCita;
use App\Services\AvisosDelOdontologo;
use App\Services\CarteroDeAvisos;
use Illuminate\Contracts\Bus\Dispatcher;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['nombre' => 'Limpieza', 'duracion_minutos' => 30]);
    Notification::fake();
});

function pedirCita()
{
    return test()->post(route('reservar.confirmar', ['servicio' => test()->servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00']), [
        'nombre' => 'Persona de Prueba', 'celular' => '00000001',
    ]);
}

function citaDe(?User $user = null): Cita
{
    $paciente = $user->titular ?? Paciente::factory()->create();

    return Cita::factory()->para(test()->odontologo, '2027-03-08 09:00')->create(['paciente_id' => $paciente->id]);
}

function alOdontologo(string $asunto): void
{
    Notification::assertSentOnDemandTimes(CitaDelPaciente::class, 1);
    Notification::assertSentOnDemand(CitaDelPaciente::class, fn (CitaDelPaciente $correo, array $canales, AnonymousNotifiable $destino): bool => $destino->routes['mail'] === test()->odontologo->user->email
        && $correo->toMail($destino)->subject === $asunto);
    expect(Aviso::sole()->estado)->toBe(EstadoAviso::Enviado);
}

test('avisa cuando reservan sin cuenta', function () {
    pedirCita()->assertRedirect(route('reservar.lista'));

    alOdontologo('Nueva cita, lunes 8 de marzo a las 09:00');
    $correo = (string) (new CitaDelPaciente(Cita::sole(), cancelada: false))->toMail(new AnonymousNotifiable)->render();
    expect($correo)->toContain('Persona de Prueba')->toContain('Limpieza')
        ->toContain(e(route('agenda', ['dia' => '2027-03-08', 'cita' => Cita::sole()->id])));
});

test('avisa cuando reservan con cuenta', function () {
    $this->actingAs(User::factory()->paciente()->create());
    pedirCita()->assertRedirect(route('reservar.lista'));

    alOdontologo('Nueva cita, lunes 8 de marzo a las 09:00');
});

test('avisa cuando cancelan con cuenta', function () {
    $user = User::factory()->paciente()->create();
    $this->actingAs($user)->post(route('mis-citas.cancelar', citaDe($user)));

    alOdontologo('Cita cancelada, lunes 8 de marzo a las 09:00');
});

test('avisa cuando cancelan desde el enlace, una sola vez', function () {
    $cancelar = $this->get(AvisosDeCita::enlace(citaDe()))->inertiaProps()['cancelar'];
    $this->post($cancelar);
    $this->post($cancelar)->assertSessionHas('error');

    alOdontologo('Cita cancelada, lunes 8 de marzo a las 09:00');
});

test('tocar dos veces avisa una sola vez', function () {
    pedirCita();
    pedirCita();
    app(AvisosDelOdontologo::class)->reservada(Cita::sole());

    alOdontologo('Nueva cita, lunes 8 de marzo a las 09:00');
});

test('lo que hace el odontólogo no le avisa', function () {
    $cita = citaDe();
    $this->actingAs($this->odontologo->user);

    $this->post(route('agenda.citas.anotar'), [
        'servicio' => $this->servicio->id, 'dia' => '2027-03-09', 'hora' => '09:00',
        'nombre' => 'Persona Anotada', 'telefono' => '00000002',
    ]);
    $this->put(route('agenda.citas.mover', $cita), ['dia' => '2027-03-08', 'hora' => '10:00']);
    $this->post(route('agenda.citas.cancelar', $cita));
    $porEnlace = Cita::factory()->para($this->odontologo, '2027-03-10 09:00')->create();
    $this->post($this->get(AvisosDeCita::enlace($porEnlace))->inertiaProps()['cancelar']);

    expect($cita->refresh()->estado)->toBe(EstadoCita::Cancelada)
        ->and($porEnlace->refresh()->estado)->toBe(EstadoCita::Cancelada)
        ->and(Aviso::count())->toBe(0);
    Notification::assertNothingSent();
});

test('datos-demo no avisa', function () {
    app()->detectEnvironment(fn () => 'local');
    $this->artisan('vidadent:datos-demo')->assertSuccessful();

    expect(Cita::count())->toBeGreaterThan(0)->and(Aviso::count())->toBe(0);
});

test('con el interruptor apagado no avisa', function () {
    $this->odontologo->forceFill(['avisar_reservas' => false])->save();
    pedirCita();

    expect(Cita::count())->toBe(1)->and(Aviso::count())->toBe(0);
    Notification::assertNothingSent();
});

test('va por la cola y no guarda datos del paciente', function () {
    Queue::fake();
    pedirCita()->assertRedirect(route('reservar.lista'));

    $aviso = Aviso::sole();
    Queue::assertPushed(EnviarAviso::class, fn (EnviarAviso $job): bool => get_object_vars($job)['aviso'] === $aviso->id
        && ! str_contains(serialize($job), 'Persona'));
    expect($aviso->estado)->toBe(EstadoAviso::Pendiente)
        ->and($aviso->clave)->toBe('reserva:'.Cita::sole()->id)
        ->and($aviso->toJson())->not->toContain('Persona')->not->toContain('example.com');
    Notification::assertNothingSent();
});

test('si la cancelan antes de avisar, no dice que hay cita nueva', function () {
    Queue::fake();
    pedirCita();
    Cita::sole()->forceFill(['estado' => EstadoCita::Cancelada])->save();

    expect(app(CarteroDeAvisos::class)->enviar(Aviso::sole()->id))->toBeFalse()->and(Aviso::count())->toBe(0);
});

test('con el correo caído la reserva queda y el aviso figura fallido', function () {
    Exceptions::fake();
    conCorreoCaido();

    pedirCita()->assertRedirect(route('reservar.lista'));

    expect(Cita::sole()->estado)->toBe(EstadoCita::Reservada)
        ->and(Aviso::sole()->only(['tipo', 'estado', 'intentos']))->toBe(['tipo' => TipoAviso::Reserva, 'estado' => EstadoAviso::Fallido, 'intentos' => 1]);
});

test('con la cola caída la reserva queda y el aviso figura fallido', function () {
    Exceptions::fake();
    $this->mock(Dispatcher::class)->shouldReceive('dispatch')->andThrow(new RuntimeException('sin cola'));

    pedirCita()->assertRedirect(route('reservar.lista'));

    expect(Cita::count())->toBe(1)
        ->and(Aviso::sole()->only(['estado', 'error']))->toBe(['estado' => EstadoAviso::Fallido, 'error' => 'No entró en la cola de envío.']);
});
