<?php

use App\Actions\SuspenderCuenta;
use App\Models\User;

test('las pantallas públicas abren sin claves de Google', function (string $ruta) {
    config(['services.google.client_id' => null]);

    $this->get(route($ruta))
        ->assertOk()
        ->when(in_array($ruta, ['login', 'registro']), fn ($r) => $r->assertInertia(fn ($p) => $p->where('conGoogle', false)));
})->with(['login', 'registro', 'password.request']);

test('cada rol llega a su lugar', function (string $rol, string $destino) {
    $user = User::factory()->$rol()->create();

    $this->post(route('login.store'), ['email' => strtoupper($user->email), 'password' => 'password'])
        ->assertRedirect('/inicio');
    $this->get('/inicio')->assertRedirect(route($destino));
})->with([
    ['paciente', 'mis-citas'],
    ['odontologo', 'agenda'],
    ['administrador', 'sistema'],
]);

test('no entra con una contraseña incorrecta', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'otra'])->assertSessionHasErrors('email');

    $this->assertGuest();
});

test('una cuenta sin contraseña no entra con ninguna', function (string $clave) {
    $user = User::factory()->sinClave()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => $clave])->assertSessionHasErrors();

    $this->assertGuest();
})->with(['', 'password']);

test('limita los intentos de ingreso', function () {
    $user = User::factory()->create();

    foreach (range(1, 5) as $_) {
        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'otra']);
    }

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');

    $this->assertGuest();
});

test('con doble factor pide el segundo paso', function () {
    $user = User::factory()->paciente()->withTwoFactor()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('two-factor.login'));
    $this->assertGuest();

    $this->post(route('two-factor.login.store'), ['recovery_code' => 'codigo-de-prueba']);
    $this->assertAuthenticatedAs($user);
});

test('una cuenta suspendida no entra', function () {
    $user = User::factory()->paciente()->suspendida()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertSessionHasErrors(['email' => 'Tu cuenta está suspendida. Comunícate con el consultorio.']);

    $this->assertGuest();
});

test('suspender saca a quien está dentro y su sesión no revive', function () {
    $user = User::factory()->paciente()->create();
    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password', 'remember' => '1']);
    $this->get(route('mis-citas'))->assertOk();
    $anterior = session()->all();

    app(SuspenderCuenta::class)->handle($user->fresh());
    auth()->forgetGuards();

    $this->get(route('mis-citas'))->assertRedirect(route('login'))->assertSessionHas('error');
    $this->assertGuest();

    $user->fresh()->forceFill(['suspendida_en' => null])->save();
    auth()->forgetGuards();

    $this->withSession($anterior)->get(route('mis-citas'))->assertRedirect(route('login'));
    $this->assertGuest();
});

test('salir cierra la sesión', function () {
    $this->actingAs(User::factory()->paciente()->create())->post(route('logout'))->assertRedirect('/');

    $this->assertGuest();
});
