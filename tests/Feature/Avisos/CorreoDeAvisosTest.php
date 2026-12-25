<?php

use App\Enums\TipoEvento;
use App\Models\Cita;
use App\Models\EventoSeguridad;
use App\Models\Odontologo;
use App\Models\User;
use App\Notifications\CambioDeCorreoDeAvisos;
use App\Notifications\CitaDelPaciente;
use App\Notifications\ConfirmarCorreoDeAvisos;
use App\Services\AvisosDelOdontologo;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->odontologo = User::factory()->odontologo()->create(['email' => 'cuenta@example.com'])->odontologo;
    $this->actingAs($this->odontologo->user);
    Notification::fake();
});

function pedirAvisosEn(string $correo): string
{
    test()->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => $correo, 'clave_avisos' => 'password'])
        ->assertSessionHasNoErrors()->assertRedirect(route('mi-cuenta'));

    return Notification::sent(new AnonymousNotifiable, ConfirmarCorreoDeAvisos::class)->last()->enlace;
}

function destinoDeAviso(Odontologo $odontologo): string
{
    $cita = Cita::factory()->para($odontologo, '2030-03-04 '.sprintf('%02d:00', 8 + Cita::count()))->create();
    app(AvisosDelOdontologo::class)->reservada($cita);

    $destino = '';
    Notification::assertSentOnDemand(CitaDelPaciente::class, function (CitaDelPaciente $aviso, array $canales, AnonymousNotifiable $quien) use (&$destino): bool {
        $destino = $quien->routes['mail'];

        return true;
    });

    return $destino;
}

test('al principio llegan al correo de la cuenta y están prendidos', function () {
    $this->get(route('mi-cuenta'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('avisos', ['correo' => 'cuenta@example.com', 'pendiente' => null, 'reservas' => true]));

    expect(destinoDeAviso($this->odontologo))->toBe('cuenta@example.com');
});

test('el correo nuevo no recibe nada hasta confirmarlo', function () {
    $enlace = pedirAvisosEn('Otro@Example.com');

    expect($this->odontologo->fresh()->correo_avisos_pendiente)->toBe('otro@example.com')
        ->and(destinoDeAviso($this->odontologo))->toBe('cuenta@example.com');
    Notification::assertSentTo($this->odontologo->user, CambioDeCorreoDeAvisos::class);

    $this->get($enlace)->assertRedirect(route('mi-cuenta'))->assertSessionHas('status');
    $odontologo = $this->odontologo->fresh();

    expect($odontologo->correoDeAvisos())->toBe('otro@example.com')
        ->and($odontologo->correo_avisos_pendiente)->toBeNull()
        ->and($odontologo->user->email)->toBe('cuenta@example.com')
        ->and(EventoSeguridad::orderBy('id')->pluck('tipo')->all())->toBe([TipoEvento::CorreoAvisosPedido, TipoEvento::CorreoAvisosConfirmado]);

    $this->get($enlace)->assertSessionHas('error');
    expect($odontologo->fresh()->correoDeAvisos())->toBe('otro@example.com');
});

test('el enlace no sirve vencido, alterado, anulado ni desde otra cuenta', function (Closure $caso) {
    $enlace = $caso(pedirAvisosEn('otro@example.com'));

    $this->get($enlace)->assertRedirect(route('mi-cuenta'))->assertSessionHas('error');

    expect(Odontologo::whereNotNull('correo_avisos')->count())->toBe(0);
})->with([
    'vencido' => [function (string $enlace) {
        test()->travel(61)->minutes();

        return $enlace;
    }],
    'alterado' => [fn (string $enlace) => str_replace('/correo/', '/correo/x', $enlace)],
    'cancelado' => [function (string $enlace) {
        test()->delete(route('mi-cuenta.avisos.cancelar'))->assertRedirect(route('mi-cuenta'));

        return $enlace;
    }],
    'otro pedido' => [function (string $enlace) {
        pedirAvisosEn('tercero@example.com');

        return $enlace;
    }],
    'contraseña cambiada' => [function (string $enlace) {
        test()->put(route('mi-cuenta.contrasena'), [
            'current_password' => 'password', 'password' => 'clave-nueva-larga', 'password_confirmation' => 'clave-nueva-larga',
        ])->assertSessionHasNoErrors();

        return $enlace;
    }],
    'otra cuenta' => [function (string $enlace) {
        test()->actingAs(User::factory()->odontologo()->create());
        pedirAvisosEn('otro@example.com');

        return $enlace;
    }],
]);

test('pide la contraseña y un correo válido', function () {
    $this->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => 'otro@example.com'])->assertSessionHasErrors('clave_avisos');
    $this->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => 'otro@example.com', 'clave_avisos' => 'mala'])->assertSessionHasErrors('clave_avisos');
    $this->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => 'otro', 'clave_avisos' => 'password'])->assertSessionHasErrors('correo_avisos');

    expect($this->odontologo->fresh()->correo_avisos_pendiente)->toBeNull();
    Notification::assertNothingSent();
});

test('volver al correo de la cuenta no pide otro enlace', function () {
    $this->odontologo->forceFill(['correo_avisos' => 'otro@example.com'])->save();

    $this->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => 'cuenta@example.com', 'clave_avisos' => 'password'])->assertSessionHasNoErrors();

    expect($this->odontologo->fresh()->correo_avisos)->toBeNull();
    Notification::assertNothingSent();
});

test('si el enlace no sale, lo dice y no queda pendiente', function () {
    Exceptions::fake();
    conCorreoCaido();

    $this->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => 'otro@example.com', 'clave_avisos' => 'password'])->assertSessionHasErrors('correo_avisos');

    expect($this->odontologo->fresh()->correo_avisos_pendiente)->toBeNull();
});

test('el interruptor se apaga y se prende', function () {
    $this->patch(route('mi-cuenta.avisos.reservas'), ['reservas' => false])->assertRedirect(route('mi-cuenta'));
    expect($this->odontologo->fresh()->avisar_reservas)->toBeFalse();

    $this->patch(route('mi-cuenta.avisos.reservas'), ['reservas' => true]);
    expect($this->odontologo->fresh()->avisar_reservas)->toBeTrue();

    $this->patch(route('mi-cuenta.avisos.reservas'), [])->assertSessionHasErrors('reservas');
});

test('el administrador y el paciente no ven ni cambian los avisos', function (string $rol) {
    $fabrica = User::factory()->$rol();
    $this->actingAs(($rol === 'administrador' ? $fabrica->withTwoFactor() : $fabrica)->create());

    $this->get(route('mi-cuenta'))->assertInertia(fn (Pagina $pagina) => $pagina->where('avisos', null));
    $this->put(route('mi-cuenta.avisos.correo'), ['correo_avisos' => 'otro@example.com', 'clave_avisos' => 'password'])->assertForbidden();
    $this->patch(route('mi-cuenta.avisos.reservas'), ['reservas' => false])->assertForbidden();
})->with(['administrador', 'paciente']);
