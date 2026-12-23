<?php

use App\Enums\Rol;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;

function crearPersonal(string $rol, string $clave, ?string $repetida = null, string $email = 'Personal@example.com')
{
    return test()->artisan('vidadent:crear-personal')
        ->expectsQuestion('Rol', $rol)
        ->expectsQuestion('Nombre completo', 'Persona de Prueba')
        ->expectsQuestion('Correo', $email)
        ->expectsQuestion('Contraseña, al menos 12 caracteres', $clave)
        ->expectsQuestion('Repite la contraseña', $repetida ?? $clave);
}

test('crea cuentas verificadas del personal', function (string $rol) {
    crearPersonal($rol, 'clave-de-prueba')->assertSuccessful()->run();

    $user = User::sole();
    expect($user->rol)->toBe(Rol::from($rol))
        ->and($user->email)->toBe('personal@example.com')
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->odontologo !== null)->toBe($rol === 'odontologo');
})->with(['odontologo', 'administrador']);

test('no acepta contraseñas cortas ni distintas', function (string $clave, string $repetida) {
    crearPersonal('administrador', $clave, $repetida)->assertFailed()->run();

    expect(User::count())->toBe(0);
})->with([['once-letras', 'once-letras'], ['clave-de-prueba', 'otra-de-prueba-']]);

test('no acepta un correo repetido', function () {
    User::factory()->create(['email' => 'personal@example.com']);

    crearPersonal('administrador', 'clave-de-prueba')->assertFailed();
});

test('no recibe la contraseña como parámetro', function () {
    $definicion = Artisan::all()['vidadent:crear-personal']->getDefinition();

    expect($definicion->getArguments())->toBeEmpty()
        ->and($definicion->hasOption('password'))->toBeFalse();
});
