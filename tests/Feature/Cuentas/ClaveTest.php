<?php

use App\Models\User;
use App\Notifications\AvisoDeCambioDeCorreo;
use App\Notifications\ConfirmarCorreoNuevo;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;

beforeEach(fn () => Notification::fake());

function cambiarClave(User $user, string $clave)
{
    return test()->post(route('password.update'), [
        'token' => Password::createToken($user),
        'email' => $user->email,
        'password' => $clave,
        'password_confirmation' => $clave,
    ]);
}

test('responde lo mismo exista o no el correo', function () {
    $user = User::factory()->create();

    $existe = $this->post(route('password.email'), ['email' => $user->email])->assertSessionHasNoErrors();
    $mensaje = session('status');
    $this->post(route('password.email'), ['email' => 'nadie@example.com'])->assertSessionHasNoErrors();

    expect(session('status'))->toBe($mensaje)->not->toBeEmpty();
    Notification::assertSentTo($user, ResetPassword::class);
    Notification::assertCount(1);
});

test('quien entra con Google puede crear su contraseña', function () {
    $user = User::factory()->paciente()->sinClave()->create();

    cambiarClave($user, 'clave-nueva')->assertRedirect(route('login'));

    expect(Hash::check('clave-nueva', $user->fresh()->password))->toBeTrue()
        ->and($user->fresh()->sesiones_version)->toBe(2);
});

test('el personal necesita 12 caracteres', function () {
    $user = User::factory()->odontologo()->create();

    cambiarClave($user, 'once-letras')->assertSessionHasErrors('password');
    cambiarClave($user, 'doce-letras-')->assertSessionHasNoErrors();
});

test('un enlace inventado no sirve', function () {
    $user = User::factory()->create();

    $this->post(route('password.update'), [
        'token' => 'inventado', 'email' => $user->email, 'password' => 'clave-nueva', 'password_confirmation' => 'clave-nueva',
    ])->assertSessionHasErrors('email');
});

test('limita los pedidos de enlace por IP', function () {
    foreach (range(1, 5) as $i) {
        $this->post(route('password.email'), ['email' => "nadie{$i}@example.com"]);
    }

    $this->post(route('password.email'), ['email' => 'nadie@example.com'])->assertSessionHasErrors('email');
});

test('el enlace firmado verifica el correo', function () {
    $user = User::factory()->paciente()->unverified()->create();
    $enlace = fn (string $correo) => URL::temporarySignedRoute('verification.verify', now()->addHour(), [
        'id' => $user->id, 'hash' => sha1($correo),
    ]);

    $this->actingAs($user)->get($enlace('otro@example.com'))->assertForbidden();
    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();

    $this->actingAs($user)->get($enlace($user->email))->assertRedirect();
    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
});

test('cambiar la contraseña pide la actual y cierra las otras sesiones', function () {
    $user = User::factory()->paciente()->create();
    $datos = ['password' => 'clave-nueva', 'password_confirmation' => 'clave-nueva'];
    $this->actingAs($user);

    $this->put(route('mi-cuenta.contrasena'), ['current_password' => 'otra', ...$datos])->assertSessionHasErrors('current_password');
    $this->put(route('mi-cuenta.contrasena'), ['current_password' => 'password', ...$datos])->assertRedirect(route('mi-cuenta'));
    $this->get(route('mi-cuenta'))->assertOk();

    $this->withSession(['sesiones_version' => 1])->get(route('mi-cuenta'))->assertRedirect(route('login'));
});

test('a quien no tiene contraseña nunca se le pide una', function () {
    $user = User::factory()->paciente()->sinClave()->create();
    $this->actingAs($user);

    $this->get(route('mi-cuenta'))->assertOk()->assertInertia(fn ($pagina) => $pagina->where('tieneClave', false));
    $this->get(route('password.confirm'))->assertRedirect(route('mi-cuenta'));
    $this->patch(route('mi-cuenta.guardar'), ['nombre' => 'Otro', 'email' => 'otro@example.com', 'telefono' => '00000000'])
        ->assertSessionHasNoErrors();
    expect($user->fresh()->email)->toBe($user->email);

    $this->post(route('mi-cuenta.enlace'))->assertRedirect(route('login'));
    $this->assertGuest();
    Notification::assertSentTo($user, ResetPassword::class);
});

test('no se puede borrar la cuenta desde la web', function () {
    $this->actingAs(User::factory()->paciente()->create())->delete('/mi-cuenta')->assertMethodNotAllowed();
});

test('los correos salen en español', function () {
    $user = User::factory()->create();
    $textos = collect([
        new VerifyEmail,
        new ResetPassword('token'),
        new ConfirmarCorreoNuevo('http://localhost/enlace'),
        new AvisoDeCambioDeCorreo('nuevo@example.com'),
    ])
        ->map(fn ($aviso) => $aviso->toMail($user))
        ->map(fn ($correo) => $correo->subject.' '.strip_tags((string) preg_replace('/<style.*?<\/style>/s', '', (string) $correo->render())))
        ->map(fn ($texto) => preg_replace('~https?://\S+~', '', $texto))
        ->implode(' ');

    expect($textos)->toContain('Verifica tu correo', 'Cambia tu contraseña', 'Confirma tu correo nuevo', 'Pidieron cambiar el correo', 'copia esta dirección')
        ->not->toMatch('/\b(your|please|email|password|regards|hello|trouble|rights|click)\b/i');
});
