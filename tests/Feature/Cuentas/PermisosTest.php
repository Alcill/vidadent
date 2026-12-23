<?php

use App\Actions\CrearTitular;
use App\Models\Paciente;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

const PAGINAS = ['mis-citas', 'agenda', 'sistema'];

test('cada rol entra a lo suyo y recibe 403 en lo ajeno', function (string $rol, string $propia) {
    $fabrica = User::factory()->$rol();
    $user = ($rol === 'administrador' ? $fabrica->withTwoFactor() : $fabrica)->create();

    foreach (PAGINAS as $pagina) {
        $this->actingAs($user)->get(route($pagina))->assertStatus($pagina === $propia ? 200 : 403);
    }
})->with([
    ['paciente', 'mis-citas'],
    ['odontologo', 'agenda'],
    ['administrador', 'sistema'],
]);

test('sin sesión va a ingresar', function (string $pagina) {
    $this->get(route($pagina))->assertRedirect(route('login'));
})->with([...PAGINAS, 'mi-cuenta', 'doble-factor', 'completar-datos', 'inicio']);

test('el administrador sin doble factor solo puede activarlo o salir', function () {
    $admin = User::factory()->administrador()->create();
    $this->actingAs($admin);

    $this->get(route('sistema'))->assertRedirect(route('doble-factor'));
    $this->get(route('mi-cuenta'))->assertRedirect(route('doble-factor'));
    $this->withSession(['auth.password_confirmed_at' => time()])->get(route('doble-factor'))
        ->assertOk()
        ->assertInertia(fn ($pagina) => $pagina->where('soloDobleFactor', true));
    $this->post(route('logout'))->assertRedirect('/');
});

test('para el odontólogo el doble factor es opcional', function () {
    $this->actingAs(User::factory()->odontologo()->create())->get(route('agenda'))->assertOk();
});

test('un paciente no ve ni cambia los datos de otro', function () {
    $ana = User::factory()->paciente()->create();
    $otro = User::factory()->paciente()->create();
    $antes = $otro->titular->only(['nombre', 'telefono', 'user_id']);

    expect($ana->can('view', $ana->titular))->toBeTrue()
        ->and($ana->can('update', $ana->titular))->toBeTrue()
        ->and($ana->can('view', $otro->titular))->toBeFalse()
        ->and($ana->can('update', $otro->titular))->toBeFalse();

    $this->actingAs($ana)->patch(route('mi-cuenta.guardar'), [
        'id' => $otro->id,
        'user_id' => $otro->id,
        'paciente_id' => $otro->titular->id,
        'nombre' => 'Cambiado',
        'email' => $ana->email,
        'telefono' => '11111111',
    ])->assertSessionHasNoErrors();

    expect($otro->titular->fresh()->only(['nombre', 'telefono', 'user_id']))->toBe($antes)
        ->and($ana->titular->fresh()->nombre)->toBe('Cambiado');
});

test('el personal no ve datos de pacientes en esta ronda', function (string $rol) {
    $paciente = User::factory()->paciente()->create()->titular;

    expect(User::factory()->$rol()->create()->can('view', $paciente))->toBeFalse();
})->with(['odontologo', 'administrador']);

test('la base protege sus reglas', function (string $regla, Closure $accion) {
    expect(fn () => DB::transaction($accion))->toThrow(QueryException::class, $regla);
})->with([
    'rol desconocido' => ['users_rol_check', fn () => DB::table('users')->insert(['name' => 'a', 'email' => 'a@example.com', 'rol' => 'jefe'])],
    'correo con otras mayúsculas' => ['users_email_unique', function () {
        DB::table('users')->insert(['name' => 'a', 'email' => 'a@example.com', 'rol' => 'paciente']);
        DB::table('users')->insert(['name' => 'b', 'email' => 'A@example.com', 'rol' => 'paciente']);
    }],
    'dos titulares' => ['pacientes_titular_unico', fn () => app(CrearTitular::class)->handle(User::factory()->paciente()->create(), 'Otro', '+59100000000', false)],
    'borrar cuenta con paciente' => ['pacientes_user_id_foreign', fn () => User::factory()->paciente()->create()->delete()],
    'borrar cuenta con odontólogo' => ['odontologos_user_id_foreign', fn () => User::factory()->odontologo()->create()->delete()],
    'personal con Google' => ['users_google_solo_pacientes', fn () => User::factory()->odontologo()->create()->forceFill(['google_id' => 'x'])->save()],
    'teléfono sin formato' => ['pacientes_telefono_internacional', fn () => Paciente::factory()->create(['telefono' => '00000000'])],
]);

test('una cuenta puede tener otros pacientes además del titular', function () {
    $user = User::factory()->paciente()->create();
    Paciente::factory()->create(['user_id' => $user->id]);

    expect($user->pacientes()->count())->toBe(2);
});
