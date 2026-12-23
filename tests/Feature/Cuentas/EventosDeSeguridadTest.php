<?php

use App\Actions\CrearPersonal;
use App\Actions\IngresarConGoogle;
use App\Actions\SuspenderCuenta;
use App\Enums\Rol;
use App\Enums\TipoEvento;
use App\Models\EventoSeguridad;
use App\Models\User;
use App\Notifications\ConfirmarCorreoNuevo;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Schema;

beforeEach(fn () => Notification::fake());

function eventos(): array
{
    return EventoSeguridad::orderBy('id')->get()->map(fn ($evento) => [$evento->tipo, $evento->user_id])->all();
}

test('anota el ingreso correcto con su IP', function () {
    $user = User::factory()->paciente()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);

    expect(eventos())->toBe([[TipoEvento::IngresoCorrecto, $user->id]])
        ->and(EventoSeguridad::sole()->ip)->toBe('127.0.0.1');
});

test('un ingreso fallido no guarda correos desconocidos ni contraseñas', function () {
    $user = User::factory()->create(['email' => 'conocido@example.com']);

    $this->post(route('login.store'), ['email' => 'desconocido@example.com', 'password' => 'clave-secreta-1']);
    $this->post(route('login.store'), ['email' => 'Conocido@example.com', 'password' => 'clave-secreta-2']);

    expect(eventos())->toBe([[TipoEvento::IngresoFallido, null], [TipoEvento::IngresoFallido, $user->id]])
        ->and(EventoSeguridad::all()->toJson())->not->toContain('example.com')->not->toContain('clave-secreta')
        ->and(Schema::getColumnListing('eventos_seguridad'))->toEqualCanonicalizing(['id', 'tipo', 'user_id', 'ip', 'creado_en']);
});

test('una cuenta suspendida que intenta entrar queda como ingreso fallido', function () {
    $user = User::factory()->paciente()->suspendida()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);

    expect(eventos())->toBe([[TipoEvento::IngresoFallido, $user->id]]);
});

test('un código de segundo paso incorrecto queda como ingreso fallido', function () {
    $user = User::factory()->paciente()->withTwoFactor()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
    $this->post(route('two-factor.login.store'), ['recovery_code' => 'inventado']);

    expect(eventos())->toBe([[TipoEvento::IngresoFallido, $user->id]]);
});

test('el límite se anota una vez por minuto', function () {
    foreach (range(1, 9) as $_) {
        $this->post(route('login.store'), ['email' => 'nadie@example.com', 'password' => 'otra']);
    }

    expect(EventoSeguridad::where('tipo', TipoEvento::LimiteAlcanzado)->count())->toBe(1)
        ->and(EventoSeguridad::where('tipo', TipoEvento::IngresoFallido)->count())->toBe(5);
});

test('también anota el límite de las rutas internas', function () {
    $user = User::factory()->paciente()->create();
    $this->actingAs($user);

    foreach (range(1, 7) as $_) {
        $respuesta = $this->put(route('mi-cuenta.contrasena'), []);
    }

    $respuesta->assertTooManyRequests();
    expect(eventos())->toBe([[TipoEvento::LimiteAlcanzado, $user->id]]);
});

test('anota los cambios de contraseña y de correo', function () {
    $user = User::factory()->paciente()->create();
    $this->actingAs($user);

    $this->put(route('mi-cuenta.contrasena'), [
        'current_password' => 'password', 'password' => 'clave-nueva', 'password_confirmation' => 'clave-nueva',
    ])->assertSessionHasNoErrors();
    $this->patch(route('mi-cuenta.guardar'), [
        'nombre' => 'Persona', 'email' => 'nuevo@example.com', 'telefono' => '00000000', 'clave_actual' => 'clave-nueva',
    ])->assertSessionHasNoErrors();
    $this->get(Notification::sent(new AnonymousNotifiable, ConfirmarCorreoNuevo::class)->sole()->enlace)->assertSessionHas('status');

    expect(eventos())->toBe([
        [TipoEvento::ContrasenaCambiada, $user->id],
        [TipoEvento::CambioCorreoPedido, $user->id],
        [TipoEvento::CambioCorreoConfirmado, $user->id],
    ]);
});

test('anota el restablecimiento de contraseña', function () {
    $user = User::factory()->create();

    $this->post(route('password.update'), [
        'token' => Password::createToken($user), 'email' => $user->email,
        'password' => 'clave-nueva', 'password_confirmation' => 'clave-nueva',
    ])->assertSessionHasNoErrors();

    expect(eventos())->toBe([[TipoEvento::ContrasenaRestablecida, $user->id]]);
});

test('anota el doble factor desactivado', function () {
    $user = User::factory()->paciente()->withTwoFactor()->create();

    $this->actingAs($user)->withSession(['auth.password_confirmed_at' => time()])->delete(route('two-factor.disable'));

    expect(eventos())->toBe([[TipoEvento::DobleFactorDesactivado, $user->id]]);
});

test('anota Google unido, suspensión y personal creado', function () {
    $paciente = User::factory()->paciente()->create(['email' => 'persona@example.com']);

    app(IngresarConGoogle::class)->handle('google-1', 'persona@example.com', true, 'Persona');
    app(IngresarConGoogle::class)->handle('google-1', 'persona@example.com', true, 'Persona');
    app(SuspenderCuenta::class)->handle($paciente);
    $personal = app(CrearPersonal::class)->handle(Rol::Odontologo, 'Persona', 'personal@example.com', 'clave-de-prueba');

    expect(eventos())->toBe([
        [TipoEvento::GoogleUnido, $paciente->id],
        [TipoEvento::CuentaSuspendida, $paciente->id],
        [TipoEvento::PersonalCreado, $personal->id],
    ])->and($personal->odontologo->horarios()->count())->toBe(11);
});

test('si anotar falla, la persona igual ingresa', function () {
    Exceptions::fake();
    $user = User::factory()->paciente()->create();
    Schema::drop('eventos_seguridad');

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])->assertRedirect('/inicio');

    $this->assertAuthenticatedAs($user);
    Exceptions::assertReportedCount(1);
});

test('el comando borra solo los de más de 180 días', function () {
    foreach ([181, 179, 0] as $dias) {
        EventoSeguridad::forceCreate(['tipo' => TipoEvento::IngresoCorrecto, 'creado_en' => now()->subDays($dias)]);
    }

    $this->artisan('vidadent:borrar-eventos')->assertSuccessful();

    expect(EventoSeguridad::count())->toBe(2);
});
