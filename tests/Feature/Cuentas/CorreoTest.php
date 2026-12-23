<?php

use App\Models\User;
use App\Notifications\AvisoDeCambioDeCorreo;
use App\Notifications\ConfirmarCorreoNuevo;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Response;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

beforeEach(fn () => Notification::fake());

function pedirCambio(User $user, string $correo): string
{
    test()->actingAs($user)->patch(route('mi-cuenta.guardar'), [
        'nombre' => $user->name,
        'email' => $correo,
        'telefono' => '00000000',
        'clave_actual' => 'password',
    ])->assertSessionHasNoErrors()->assertRedirect(route('mi-cuenta'));

    return Notification::sent(new AnonymousNotifiable, ConfirmarCorreoNuevo::class)->last()->enlace;
}

function enlaceDeVerificacion(User $user): string
{
    return (string) (new VerifyEmail)->toMail($user)->actionUrl;
}

function entrarConGoogle(string $googleId, string $correo): void
{
    config(['services.google' => [
        'client_id' => 'cliente-de-prueba',
        'client_secret' => 'secreto-de-prueba',
        'redirect' => 'http://localhost/ingresar/google/retorno',
        'guzzle' => ['handler' => HandlerStack::create(new MockHandler([
            new Response(200, [], (string) json_encode(['access_token' => 'token-de-prueba', 'expires_in' => 3600])),
            new Response(200, [], (string) json_encode([
                'sub' => $googleId, 'name' => 'Persona', 'email' => $correo, 'email_verified' => true,
            ])),
        ]))],
    ]]);

    test()->withSession(['state' => 'estado'])->get(route('google.retorno', ['code' => 'codigo', 'state' => 'estado']));
}

function salir(): void
{
    test()->post(route('logout'));
    auth()->forgetGuards();
}

test('quien pone un correo ajeno no entra a la cuenta de su dueña', function () {
    entrarConGoogle('google-1', 'primera@example.com');
    $primera = User::sole();
    $this->post(route('completar-datos.guardar'), ['nombre' => 'Primera', 'telefono' => '00000000']);
    salir();
    $this->post(route('password.update'), [
        'token' => Password::createToken($primera),
        'email' => $primera->email,
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertSessionHasNoErrors();

    $enlace = pedirCambio($primera->fresh(), 'duena@example.com');
    salir();

    $this->post(route('password.email'), ['email' => 'duena@example.com']);
    Notification::assertNotSentTo($primera, ResetPassword::class);

    $this->post(route('registro.guardar'), [
        'nombre' => 'Dueña',
        'email' => 'duena@example.com',
        'telefono' => '00000000',
        'password' => 'clave-de-duena',
        'password_confirmation' => 'clave-de-duena',
    ])->assertSessionHasNoErrors();
    $duena = User::where('email', 'duena@example.com')->sole();
    $this->get(enlaceDeVerificacion($duena))->assertRedirect();
    salir();

    entrarConGoogle('google-1', 'primera@example.com');
    $this->assertAuthenticatedAs($primera);
    $this->get($enlace)->assertRedirect(route('mi-cuenta'))->assertSessionHas('error');

    expect($duena->id)->not->toBe($primera->id)
        ->and($duena->fresh()->google_id)->toBeNull()
        ->and($duena->fresh()->hasVerifiedEmail())->toBeTrue()
        ->and($primera->fresh()->email)->toBe('primera@example.com');
});

test('el correo actual sigue sirviendo hasta confirmar el nuevo', function () {
    $user = User::factory()->paciente()->create(['email' => 'actual@example.com']);
    $enlace = pedirCambio($user, 'Nuevo@Example.com');

    expect($user->fresh())
        ->email->toBe('actual@example.com')
        ->correo_pendiente->toBe('nuevo@example.com')
        ->hasVerifiedEmail()->toBeTrue();
    Notification::assertSentTo($user, AvisoDeCambioDeCorreo::class);
    Notification::assertSentOnDemand(
        ConfirmarCorreoNuevo::class,
        fn ($aviso, $canales, $destino) => $destino->routes['mail'] === 'nuevo@example.com',
    );
    $this->get(route('mi-cuenta'))->assertOk()
        ->assertInertia(fn ($pagina) => $pagina->where('cuenta.correoPendiente', 'nuevo@example.com'));

    salir();
    $this->post(route('login.store'), ['email' => 'nuevo@example.com', 'password' => 'password']);
    $this->assertGuest();
    $this->post(route('login.store'), ['email' => 'actual@example.com', 'password' => 'password']);
    $this->assertAuthenticatedAs($user);

    $this->get($enlace)->assertRedirect(route('mi-cuenta'))->assertSessionHas('status');
    expect($user->fresh())
        ->email->toBe('nuevo@example.com')
        ->correo_pendiente->toBeNull()
        ->hasVerifiedEmail()->toBeTrue();

    $this->get($enlace)->assertSessionHas('error');
});

test('cambiar el correo pide la contraseña y no acepta uno en uso', function () {
    $user = User::factory()->paciente()->create();
    User::factory()->create(['email' => 'ocupado@example.com']);
    $datos = ['nombre' => $user->name, 'telefono' => '00000000'];
    $this->actingAs($user);

    $this->patch(route('mi-cuenta.guardar'), [...$datos, 'email' => 'nuevo@example.com'])
        ->assertSessionHasErrors('clave_actual');
    $this->patch(route('mi-cuenta.guardar'), [...$datos, 'email' => 'OCUPADO@example.com', 'clave_actual' => 'password'])
        ->assertSessionHasErrors('email');

    expect($user->fresh()->correo_pendiente)->toBeNull();
    Notification::assertNothingSent();
});

test('el enlace no sirve vencido, alterado, anulado ni desde otra cuenta', function (Closure $caso) {
    $user = User::factory()->paciente()->create(['email' => 'actual@example.com']);
    $enlace = $caso($user, pedirCambio($user, 'nuevo@example.com')) ?? test()->fail('Falta el enlace');

    $this->get($enlace)->assertRedirect(route('mi-cuenta'))->assertSessionHas('error');

    expect(User::where('email', 'nuevo@example.com')->exists())->toBeFalse()
        ->and($user->fresh()->email)->toBe('actual@example.com');
})->with([
    'vencido' => [function (User $user, string $enlace) {
        test()->travel(61)->minutes();

        return $enlace;
    }],
    'código alterado' => [fn (User $user, string $enlace) => str_replace('/correo/', '/correo/x', $enlace)],
    'vencimiento alterado' => [fn (User $user, string $enlace) => str_replace('expires=', 'expires=9', $enlace)],
    'cancelado' => [function (User $user, string $enlace) {
        test()->delete(route('mi-cuenta.correo.cancelar'))->assertRedirect(route('mi-cuenta'));

        return $enlace;
    }],
    'otro pedido' => [function (User $user, string $enlace) {
        pedirCambio($user, 'otro@example.com');

        return $enlace;
    }],
    'otro pedido y vuelta al mismo correo' => [function (User $user, string $enlace) {
        pedirCambio($user, 'otro@example.com');
        pedirCambio($user, 'nuevo@example.com');

        return $enlace;
    }],
    'contraseña cambiada' => [function (User $user, string $enlace) {
        test()->put(route('mi-cuenta.contrasena'), [
            'current_password' => 'password', 'password' => 'clave-nueva', 'password_confirmation' => 'clave-nueva',
        ])->assertSessionHasNoErrors();

        return $enlace;
    }],
    'otra cuenta' => [function (User $user, string $enlace) {
        $otra = User::factory()->paciente()->create();
        pedirCambio($otra, 'nuevo@example.com');
        test()->actingAs($otra);

        return $enlace;
    }],
]);

test('sin sesión, el enlace pide ingresar y no cambia nada', function () {
    $user = User::factory()->paciente()->create(['email' => 'actual@example.com']);
    $enlace = pedirCambio($user, 'nuevo@example.com');
    salir();

    $this->get($enlace)->assertRedirect(route('login'));

    expect($user->fresh()->email)->toBe('actual@example.com');
});

test('si otra persona tomó el correo, el cambio se rechaza', function () {
    $user = User::factory()->paciente()->create(['email' => 'actual@example.com']);
    $enlace = pedirCambio($user, 'nuevo@example.com');
    User::factory()->create(['email' => 'nuevo@example.com']);

    $this->get($enlace)->assertRedirect(route('mi-cuenta'))
        ->assertSessionHas('error', 'Ese correo ya lo usa otra cuenta. Tu correo sigue siendo el de antes.');

    expect($user->fresh())->email->toBe('actual@example.com')->correo_pendiente->toBeNull();
});

test('si lo toman en el último instante, tampoco hay error 500', function () {
    $user = User::factory()->paciente()->create(['email' => 'actual@example.com']);
    $enlace = pedirCambio($user, 'nuevo@example.com');
    $tomado = false;
    User::updating(function (User $cuenta) use (&$tomado): void {
        if (! $tomado && $cuenta->isDirty('email')) {
            $tomado = true;
            User::factory()->create(['email' => 'nuevo@example.com']);
        }
    });

    $this->get($enlace)->assertRedirect(route('mi-cuenta'))->assertSessionHas('error');

    expect($tomado)->toBeTrue()
        ->and($user->fresh()->email)->toBe('actual@example.com');
});

test('el correo pendiente no se asigna en masa', function () {
    expect((new User)->isFillable('correo_pendiente'))->toBeFalse();
});

test('corrige el correo si nunca se verificó', function () {
    $user = User::factory()->paciente()->unverified()->create(['email' => 'mal@example.com']);
    $viejo = enlaceDeVerificacion($user);
    $this->actingAs($user);

    $this->patch(route('correo.corregir'), ['email' => 'bien@example.com', 'clave_actual' => 'otra'])
        ->assertSessionHasErrors('clave_actual');
    $this->patch(route('correo.corregir'), ['email' => 'Bien@Example.com', 'clave_actual' => 'password'])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('verification.notice'));

    expect($user->fresh())->email->toBe('bien@example.com')->hasVerifiedEmail()->toBeFalse();
    Notification::assertSentTo($user, VerifyEmail::class);

    $this->actingAs($user->fresh())->get($viejo)->assertForbidden();
    $this->get(enlaceDeVerificacion($user->fresh()))->assertRedirect();
    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
});

test('no corrige hacia un correo en uso', function () {
    User::factory()->create(['email' => 'ocupado@example.com']);
    $user = User::factory()->paciente()->unverified()->create();

    $this->actingAs($user)->patch(route('correo.corregir'), ['email' => 'OCUPADO@example.com', 'clave_actual' => 'password'])
        ->assertSessionHasErrors('email');
});

test('una cuenta verificada no puede usar la corrección', function () {
    $user = User::factory()->paciente()->create(['email' => 'actual@example.com']);

    $this->actingAs($user)->patch(route('correo.corregir'), ['email' => 'nuevo@example.com', 'clave_actual' => 'password'])
        ->assertForbidden();

    expect($user->fresh()->email)->toBe('actual@example.com');
    Notification::assertNothingSent();
});

test('limita las correcciones de correo', function () {
    $user = User::factory()->paciente()->unverified()->create(['email' => 'mal@example.com']);
    $this->actingAs($user);

    foreach (range(1, 5) as $_) {
        $this->patch(route('correo.corregir'), ['email' => 'bien@example.com', 'clave_actual' => 'otra']);
    }

    $this->patch(route('correo.corregir'), ['email' => 'bien@example.com', 'clave_actual' => 'password'])
        ->assertSessionHasErrors('email');
    expect($user->fresh()->email)->toBe('mal@example.com');
});

test('restablecer la contraseña quita Google solo si el correo no estaba verificado', function (bool $verificado) {
    $user = User::factory()->paciente()->create(['email_verified_at' => $verificado ? now() : null]);
    $user->forceFill(['google_id' => 'google-1'])->save();

    $this->post(route('password.update'), [
        'token' => Password::createToken($user),
        'email' => $user->email,
        'password' => 'clave-nueva',
        'password_confirmation' => 'clave-nueva',
    ])->assertSessionHasNoErrors();

    expect($user->fresh()->google_id)->toBe($verificado ? 'google-1' : null);
})->with(['sin verificar' => false, 'verificado' => true]);
