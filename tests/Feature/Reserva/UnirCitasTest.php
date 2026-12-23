<?php

use App\Actions\IngresarConGoogle;
use App\Actions\PedirCambioDeCorreo;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\User;
use App\Notifications\ConfirmarCorreoNuevo;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;

beforeEach(function () {
    $this->ficha = Paciente::factory()->create(['nombre' => 'Persona de Prueba', 'correo' => 'persona@example.com']);
    $this->cita = Cita::factory()->para(odontologoConHorario(), '2027-03-08 09:00')->create(['paciente_id' => $this->ficha->id]);
});

test('las citas pasan a la cuenta al comprobar el correo, no antes', function () {
    $user = User::factory()->paciente()->create(['email' => 'persona@example.com', 'email_verified_at' => null]);
    expect($this->ficha->refresh()->user_id)->toBeNull();

    $this->actingAs($user)->get(URL::temporarySignedRoute('verification.verify', now()->addHour(), [
        'id' => $user->id,
        'hash' => sha1($user->email),
    ]))->assertRedirect();

    expect($this->ficha->refresh()->user_id)->toBe($user->id)
        ->and($this->ficha->correo)->toBeNull()
        ->and($this->ficha->es_titular)->toBeFalse();
});

test('las citas pasan a la cuenta al entrar con Google', function () {
    $user = app(IngresarConGoogle::class)->handle('google-1', 'persona@example.com', true, 'Persona de Prueba');

    expect($this->ficha->refresh()->user_id)->toBe($user->id);
});

test('las citas pasan a la cuenta al cambiar el correo', function () {
    $user = User::factory()->paciente()->create();
    Notification::fake();

    app(PedirCambioDeCorreo::class)->handle($user, 'persona@example.com');
    $enlace = '';
    Notification::assertSentOnDemand(ConfirmarCorreoNuevo::class, function (ConfirmarCorreoNuevo $aviso) use (&$enlace): bool {
        $enlace = $aviso->toMail(new stdClass)->actionUrl;

        return true;
    });
    $this->actingAs($user)->get($enlace)->assertRedirect(route('mi-cuenta'));

    expect($this->ficha->refresh()->user_id)->toBe($user->id);
});

test('por teléfono no se une', function () {
    $user = User::factory()->paciente()->create(['email' => 'otra@example.com', 'email_verified_at' => null]);

    $user->markEmailAsVerified();
    event(new Verified($user));

    expect($user->titular->telefono)->toBe($this->ficha->telefono)
        ->and($this->ficha->refresh()->user_id)->toBeNull();
});

test('el personal no recibe citas de pacientes', function () {
    $user = User::factory()->odontologo()->create(['email' => 'persona@example.com']);
    event(new Verified($user));

    expect($this->ficha->refresh()->user_id)->toBeNull();
});
