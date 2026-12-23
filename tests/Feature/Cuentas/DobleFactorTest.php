<?php

use App\Enums\TipoEvento;
use App\Models\EventoSeguridad;
use App\Models\User;
use PragmaRX\Google2FA\Google2FA;

test('activar pide confirmar un código y muestra los de respaldo una sola vez', function () {
    $admin = User::factory()->administrador()->create();
    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()]);

    $this->post(route('two-factor.enable'))->assertRedirect();
    $clave = $this->get(route('doble-factor'))->inertiaProps('configuracion.clave');

    $this->post(route('two-factor.confirm'), ['code' => '000000'])
        ->assertSessionHasErrorsIn('confirmTwoFactorAuthentication', 'code');
    $this->get(route('sistema'))->assertRedirect(route('doble-factor'));

    $codigo = app(Google2FA::class)->getCurrentOtp($clave);
    $this->from(route('doble-factor'))->post(route('two-factor.confirm'), ['code' => $codigo])->assertRedirect(route('doble-factor'));

    expect($this->get(route('doble-factor'))->inertiaProps('codigos'))->toHaveCount(8)
        ->and($this->get(route('doble-factor'))->inertiaProps('codigos'))->toBeEmpty();
    $this->get(route('sistema'))->assertOk();
    expect(EventoSeguridad::sole())->tipo->toBe(TipoEvento::DobleFactorActivado)->user_id->toBe($admin->id);
});

test('los ajustes piden confirmar la contraseña', function () {
    $this->actingAs(User::factory()->paciente()->create())->get(route('doble-factor'))->assertRedirect(route('password.confirm'));
});
