<?php

use App\Enums\EstadoAviso;
use App\Enums\EstadoCita;
use App\Enums\TipoAviso;
use App\Models\Aviso;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\User;
use App\Notifications\ListaDeHoy;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 18:00'));
    $this->odontologo = odontologoConHorario();
    $this->odontologo->forceFill(['correo_avisos' => 'devprueba@example.com'])->save();
    $this->admin = User::factory()->administrador()->withTwoFactor()->create();
    $this->actingAs($this->admin);
    Notification::fake();
});

function citaDeHoy(string $hora = '19:00', array $datos = []): Cita
{
    return Cita::factory()->para(test()->odontologo, "2027-03-01 {$hora}")->create($datos);
}

test('reenvía a cualquier hora y lo cuenta en la página', function () {
    citaDeHoy();
    $this->get(route('sistema'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->component('sistema')
        ->where('destino', 'de•••••@example.com')
        ->where('reenvio', null)->where('lista', null)->where('espera', 0));

    $this->post(route('sistema.reenviar'))->assertRedirect(route('sistema'))->assertSessionHasNoErrors();

    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 1);
    expect(Aviso::sole()->only(['tipo', 'estado', 'pedido_por']))
        ->toBe(['tipo' => TipoAviso::ListaReenviada, 'estado' => EstadoAviso::Enviado, 'pedido_por' => $this->admin->id]);
    $this->get(route('sistema'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('reenvio.estado', 'enviado')->where('reenvio.dia', 'hoy')->where('reenvio.hora', '18:00')
        ->where('lista', null)->where('espera', 30));
});

test('reenvía aunque la de la mañana ya salió', function () {
    $this->travelTo(enBolivia('2027-03-01 07:00'));
    citaDeHoy();
    $this->artisan('vidadent:lista-de-hoy');
    $this->travelTo(enBolivia('2027-03-01 18:00'));
    $this->post(route('sistema.reenviar'));

    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 2);
    $this->get(route('sistema'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('lista.dia', 'hoy')->where('lista.hora', '07:00')->where('reenvio.dia', 'hoy')->where('reenvio.hora', '18:00'));
});

test('reenviar a las 6:30 no quita la de las 7:00', function () {
    citaDeHoy();
    $this->travelTo(enBolivia('2027-03-01 06:30'));
    $this->post(route('sistema.reenviar'));
    $this->travelTo(enBolivia('2027-03-01 07:00'));
    $this->artisan('vidadent:lista-de-hoy');

    expect(Aviso::orderBy('id')->pluck('tipo')->all())->toBe([TipoAviso::ListaReenviada, TipoAviso::Lista]);
    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 2);
});

test('sin citas lo dice y no envía', function () {
    citaDeHoy(datos: ['estado' => EstadoCita::Cancelada]);

    $this->post(route('sistema.reenviar'))->assertSessionHasErrors(['lista' => 'Hoy no hay citas. No se envió nada.']);

    Notification::assertNothingSent();
    expect(Aviso::count())->toBe(0);
});

test('dos veces seguidas envía una, y a los 30 segundos otra', function () {
    citaDeHoy();
    $this->post(route('sistema.reenviar'))->assertSessionHasNoErrors();
    $this->post(route('sistema.reenviar'))->assertSessionHasErrors('lista');
    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 1);

    $this->travel(31)->seconds();
    $this->post(route('sistema.reenviar'))->assertSessionHasNoErrors();
    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 2);
});

test('si falla lo explica', function () {
    conCorreoCaido();
    citaDeHoy();

    $this->post(route('sistema.reenviar'))->assertRedirect(route('sistema'));

    $this->get(route('sistema'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('reenvio.estado', 'fallido')
        ->where('reenvio.error', 'El servidor de correo no es el correcto. Revisa MAIL_HOST y MAIL_PORT.'));
});

test('el administrador no recibe datos de citas ni pacientes', function () {
    foreach (['19:00', '19:30'] as $hora) {
        citaDeHoy($hora, ['paciente_id' => Paciente::factory()->create(['nombre' => 'Persona Reservada', 'telefono' => '+59100000099'])->id]);
    }

    $respuestas = [
        $this->get(route('sistema'))->getContent(),
        $this->followingRedirects()->post(route('sistema.reenviar'))->getContent(),
        $this->get(route('mi-cuenta'))->getContent(),
    ];

    foreach ($respuestas as $contenido) {
        expect($contenido)->not->toContain('Persona Reservada')->not->toContain('00000099')
            ->not->toContain('19:00')->not->toContain('19:30')
            ->not->toContain('2 citas')->not->toContain('devprueba');
    }

    $props = $this->get(route('sistema'))->inertiaProps();
    expect(array_keys($props['reenvio']))->toBe(['id', 'estado', 'dia', 'hora', 'error', 'detenido']);
});

test('los demás no pueden reenviar', function (string $rol) {
    citaDeHoy();
    $user = $rol === 'odontologo' ? $this->odontologo->user : User::factory()->paciente()->create();

    $this->actingAs($user)->post(route('sistema.reenviar'))->assertForbidden();
    Notification::assertNothingSent();
})->with(['odontologo', 'paciente']);

test('sin doble factor o sin sesión no se reenvía', function () {
    citaDeHoy();
    $this->actingAs(User::factory()->administrador()->create())->post(route('sistema.reenviar'))->assertRedirect(route('doble-factor'));
    auth()->logout();
    $this->post(route('sistema.reenviar'))->assertRedirect(route('login'));

    Notification::assertNothingSent();
});

test('dice si la lista de la mañana quedó detenida', function () {
    Aviso::forceCreate(['odontologo_id' => $this->odontologo->id, 'tipo' => TipoAviso::Lista, 'clave' => 'lista:1', 'creado_en' => now()->subMinutes(4)]);

    $this->get(route('sistema'))->assertInertia(fn (Pagina $pagina) => $pagina->where('lista.detenido', true));
});
