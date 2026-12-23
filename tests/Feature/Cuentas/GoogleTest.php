<?php

use App\Enums\Rol;
use App\Models\User;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Response;
use Illuminate\Testing\TestResponse;

beforeEach(fn () => config(['services.google' => [
    'client_id' => 'cliente-de-prueba',
    'client_secret' => 'secreto-de-prueba',
    'redirect' => 'http://localhost/ingresar/google/retorno',
]]));

function volverDeGoogle(array $datos = [], string $state = 'estado'): TestResponse
{
    config(['services.google.guzzle' => ['handler' => HandlerStack::create(new MockHandler([
        new Response(200, [], (string) json_encode(['access_token' => 'token-de-prueba', 'expires_in' => 3600])),
        new Response(200, [], (string) json_encode([
            'sub' => 'google-1',
            'name' => 'Persona de Prueba',
            'email' => 'persona@example.com',
            'email_verified' => true,
            ...$datos,
        ])),
    ]))]]);

    return test()->withSession(['state' => 'estado'])
        ->get(route('google.retorno', ['code' => 'codigo', 'state' => $state]));
}

test('envía a Google con state y solo los permisos necesarios', function () {
    $destino = $this->get(route('google.ir'))->assertRedirect()->headers->get('Location');
    parse_str((string) parse_url($destino, PHP_URL_QUERY), $consulta);

    expect($destino)->toStartWith('https://accounts.google.com/')
        ->and($consulta['scope'])->toBe('openid email profile')
        ->and($consulta['state'])->toBe(session('state'))->not->toBeEmpty();
});

test('sin claves no hay botón ni rutas', function () {
    config(['services.google.client_secret' => null]);

    $this->get(route('google.ir'))->assertNotFound();
    $this->get(route('google.retorno', ['code' => 'x']))->assertNotFound();
});

test('con claves aparece el botón', function () {
    $this->get(route('login'))->assertInertia(fn ($pagina) => $pagina->where('conGoogle', true));
});

test('rechaza un state distinto', function () {
    volverDeGoogle(state: 'otro')->assertRedirect(route('login'))->assertSessionHas('error');

    $this->assertGuest();
    expect(User::count())->toBe(0);
});

test('no entra si Google no verificó el correo', function (mixed $verificado) {
    $user = User::factory()->paciente()->create(['email' => 'persona@example.com']);

    volverDeGoogle(['email_verified' => $verificado])->assertRedirect(route('login'))->assertSessionHas('error');

    $this->assertGuest();
    expect($user->fresh()->google_id)->toBeNull();
})->with([false, null, 'false']);

test('entra quien ya unió su cuenta, aunque cambie su correo en Google', function () {
    $user = User::factory()->paciente()->create(['email' => 'antes@example.com'])->forceFill(['google_id' => 'google-1']);
    $user->save();

    volverDeGoogle(['email' => 'despues@example.com'])->assertRedirect('/inicio');

    $this->assertAuthenticatedAs($user);
    expect($user->fresh()->email)->toBe('antes@example.com');
});

test('un correo nuevo crea un paciente verificado y pide el teléfono', function () {
    volverDeGoogle()->assertRedirect('/inicio');

    $user = User::sole();
    expect($user->rol)->toBe(Rol::Paciente)
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->tieneClave())->toBeFalse();

    $this->get(route('mis-citas'))->assertRedirect(route('completar-datos'));
    $this->post(route('completar-datos.guardar'), ['nombre' => 'Persona', 'telefono' => 'mal'])->assertSessionHasErrors('telefono');
    $this->post(route('completar-datos.guardar'), ['nombre' => 'Persona', 'telefono' => '00000000'])->assertRedirect('/inicio');
    auth()->forgetGuards();
    $this->get(route('mis-citas'))->assertOk();

    expect($user->fresh()->titular->telefono)->toBe('+59100000000');
});

test('une Google a un paciente verificado y conserva su contraseña', function () {
    $user = User::factory()->paciente()->create(['email' => 'persona@example.com']);

    volverDeGoogle(['email' => 'Persona@Example.com'])->assertRedirect('/inicio');

    $this->assertAuthenticatedAs($user);
    expect($user->fresh()->google_id)->toBe('google-1')
        ->and($user->fresh()->password)->toBe($user->password);
});

test('si el correo no estaba verificado, borra la contraseña y cierra las otras sesiones', function () {
    $user = User::factory()->paciente()->unverified()->withTwoFactor()->create(['email' => 'persona@example.com']);
    $sesionAjena = $user->sesiones_version;

    volverDeGoogle()->assertRedirect(route('mi-cuenta'));

    $this->assertAuthenticatedAs($user);
    $user->refresh();
    expect($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->tieneClave())->toBeFalse()
        ->and($user->two_factor_secret)->toBeNull()
        ->and($user->google_id)->toBe('google-1');

    $this->get(route('mis-citas'))->assertOk();
    $this->withSession(['sesiones_version' => $sesionAjena])->get(route('mis-citas'))->assertRedirect(route('login'));
});

test('el personal no entra ni se une con Google', function (string $rol) {
    $user = User::factory()->$rol()->create(['email' => 'persona@example.com']);

    volverDeGoogle()->assertRedirect(route('login'))->assertSessionHas('error');

    $this->assertGuest();
    expect($user->fresh()->google_id)->toBeNull();
})->with(['odontologo', 'administrador']);

test('una cuenta suspendida no entra con Google', function (?string $googleId) {
    $user = User::factory()->paciente()->suspendida()->create(['email' => 'persona@example.com']);
    $user->forceFill(['google_id' => $googleId])->save();

    volverDeGoogle()->assertRedirect(route('login'))->assertSessionHas('error');

    $this->assertGuest();
    expect($user->fresh()->google_id)->toBe($googleId);
})->with([null, 'google-1']);

test('si cancela en Google vuelve a ingresar sin error', function () {
    $this->get(route('google.retorno', ['error' => 'access_denied']))
        ->assertRedirect(route('login'))
        ->assertSessionMissing('error');
});

test('no reemplaza una cuenta de Google por otra', function () {
    $user = User::factory()->paciente()->create(['email' => 'persona@example.com']);
    $user->forceFill(['google_id' => 'google-2'])->save();

    volverDeGoogle()->assertRedirect(route('login'))->assertSessionHas('error');

    $this->assertGuest();
    expect($user->fresh()->google_id)->toBe('google-2');
});

test('con doble factor también pide el segundo paso', function () {
    User::factory()->paciente()->withTwoFactor()->create(['email' => 'persona@example.com']);

    volverDeGoogle()->assertRedirect(route('two-factor.login'));
    $this->assertGuest();
});

test('limita los intentos con Google', function () {
    foreach (range(1, 10) as $_) {
        $this->get(route('google.ir'));
    }

    $this->get(route('google.ir'))->assertRedirect(route('login'))->assertSessionHas('error');
});
