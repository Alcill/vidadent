<?php

use App\Enums\Rol;
use App\Models\Paciente;
use App\Models\User;
use App\Rules\Telefono;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Notification;

function datosDeRegistro(array $cambios = []): array
{
    return [
        'nombre' => 'Persona de Prueba',
        'email' => 'persona@example.com',
        'telefono' => '00000000',
        'password' => 'clave-segura',
        'password_confirmation' => 'clave-segura',
        ...$cambios,
    ];
}

beforeEach(fn () => Notification::fake());

test('crea la cuenta y su paciente titular, y pide verificar el correo', function () {
    $this->post(route('registro.guardar'), datosDeRegistro())->assertRedirect(route('verification.notice'));

    $user = User::sole();

    expect($user->rol)->toBe(Rol::Paciente)
        ->and($user->hasVerifiedEmail())->toBeFalse()
        ->and($user->titular->telefono)->toBe('+59100000000')
        ->and($user->titular->acepta_mensajes_en)->toBeNull();

    $this->assertAuthenticatedAs($user);
    Notification::assertSentTo($user, VerifyEmail::class);
    $this->get(route('mis-citas'))->assertRedirect(route('verification.notice'));
});

test('guarda la fecha cuando acepta mensajes', function () {
    $this->post(route('registro.guardar'), datosDeRegistro(['acepta_mensajes' => '1']));

    expect(Paciente::sole()->acepta_mensajes_en)->not->toBeNull();
});

test('nadie se registra con otro rol ni con campos internos', function (string $rol) {
    $this->post(route('registro.guardar'), datosDeRegistro([
        'rol' => $rol,
        'google_id' => 'robado',
        'email_verified_at' => now()->toDateTimeString(),
    ]));

    $user = User::sole();

    expect($user->rol)->toBe(Rol::Paciente)
        ->and($user->google_id)->toBeNull()
        ->and($user->hasVerifiedEmail())->toBeFalse();
})->with(['odontologo', 'administrador']);

test('rechaza un correo repetido con otras mayúsculas', function () {
    User::factory()->create(['email' => 'persona@example.com']);

    $this->post(route('registro.guardar'), datosDeRegistro(['email' => 'PERSONA@Example.com']))
        ->assertSessionHasErrors('email');

    expect(User::count())->toBe(1);
});

test('si falla el paciente, no queda la cuenta', function () {
    Paciente::creating(fn () => throw new RuntimeException('falla de prueba'));

    $this->post(route('registro.guardar'), datosDeRegistro())->assertServerError();

    expect(User::count())->toBe(0);
    $this->assertGuest();
});

test('acepta teléfonos válidos', function (string $escrito, string $guardado) {
    expect(Telefono::normalizar($escrito))->toBe($guardado);
})->with([
    ['00000000', '+59100000000'],
    ['0000-0000', '+59100000000'],
    ['+591 0000 0000', '+59100000000'],
    ['+12345678', '+12345678'],
    ['+123456789012345', '+123456789012345'],
]);

test('rechaza teléfonos inválidos', function (mixed $telefono) {
    $this->post(route('registro.guardar'), datosDeRegistro(['telefono' => $telefono]))
        ->assertSessionHasErrors('telefono');

    expect(User::count())->toBe(0);
})->with(['', '0000000', '000000000', '+1234567', '+1234567890123456', '+01234567', 'abcdefgh', [['00000000']]]);

test('pide una contraseña de 8 caracteres', function () {
    $this->post(route('registro.guardar'), datosDeRegistro(['password' => 'corta12', 'password_confirmation' => 'corta12']))
        ->assertSessionHasErrors('password');
});

test('limita los registros por IP', function () {
    foreach (range(1, 10) as $_) {
        $this->post(route('registro.guardar'), []);
    }

    $this->post(route('registro.guardar'), datosDeRegistro())->assertSessionHasErrors('email');

    expect(User::count())->toBe(0);
});
