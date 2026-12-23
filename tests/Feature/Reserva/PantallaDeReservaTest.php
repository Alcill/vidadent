<?php

use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Notifications\CitaConfirmada;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    Notification::fake();
});

function consultorioListo(): Servicio
{
    test()->odontologo = odontologoConHorario();

    return Servicio::factory()->create(['nombre' => 'Consulta', 'duracion_minutos' => 30]);
}

test('la reserva completa con cuenta', function () {
    $servicio = consultorioListo();
    $user = User::factory()->paciente()->create();
    $eleccion = ['servicio' => $servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00'];

    $this->actingAs($user)->get(route('reservar', $eleccion))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('paso', 'confirmar')
        ->where('conCuenta', true)
        ->where('persona.nombre', $user->titular->nombre));
    $this->post(route('reservar.confirmar', $eleccion))->assertRedirect(route('reservar.lista'));

    expect(Cita::sole()->only(['paciente_id', 'creada_por']))->toBe([
        'paciente_id' => $user->titular->id,
        'creada_por' => $user->id,
    ]);
    Notification::assertSentOnDemand(
        CitaConfirmada::class,
        fn ($aviso, $canales, $destino) => $destino->routes['mail'] === $user->email,
    );
});

test('con cuenta, la hora ocupada vuelve a la hora', function () {
    $servicio = consultorioListo();
    Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create();

    $this->actingAs(User::factory()->paciente()->create())
        ->post(route('reservar.confirmar', ['servicio' => $servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00']))
        ->assertRedirect(route('reservar', ['servicio' => $servicio->id, 'dia' => '2027-03-08']))
        ->assertSessionHas('error', 'Esa hora se acaba de ocupar. Elige otra.');

    expect(Cita::count())->toBe(1);
});

test('con cuenta y el tope lleno lo dice antes de empezar', function () {
    consultorioListo();
    $user = User::factory()->paciente()->create();

    foreach (['09:00', '10:00'] as $hora) {
        Cita::factory()->para($this->odontologo, "2027-03-08 {$hora}")->create(['paciente_id' => $user->titular->id]);
    }

    $this->actingAs($user)->get(route('reservar'))
        ->assertInertia(fn (Pagina $pagina) => $pagina->where('paso', 'tope'));
});

test('el calendario pinta cada día según lo ocupado', function () {
    $servicio = consultorioListo();
    $ocupar = fn (string $dia, array $tramos) => array_map(
        fn (array $tramo) => Cita::factory()->para($this->odontologo, "{$dia} {$tramo[0]}", $tramo[1])->create(),
        $tramos,
    );
    $ocupar('2027-03-08', [['08:00', 240], ['14:00', 30]]);
    $ocupar('2027-03-09', [['08:00', 240], ['14:00', 60]]);
    $ocupar('2027-03-10', [['08:00', 240], ['14:00', 360]]);

    $this->get(route('reservar', ['servicio' => $servicio->id, 'mes' => '2027-03']))
        ->assertInertia(fn (Pagina $pagina) => $pagina
            ->where('paso', 'dia')
            ->where('calendario.anterior', null)
            ->where('calendario.siguiente', '2027-04')
            ->has('calendario.dias', 31)
            ->where('calendario.dias', fn ($dias) => collect($dias)->pluck('estado', 'fecha')->only([
                '2027-03-01', '2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10',
            ])->all() === [
                '2027-03-01' => 'fuera',
                '2027-03-07' => 'cerrado',
                '2027-03-08' => 'libre',
                '2027-03-09' => 'pocas',
                '2027-03-10' => 'lleno',
            ]));
});

test('no se pasa de los 60 días', function () {
    $servicio = consultorioListo();

    $this->get(route('reservar', ['servicio' => $servicio->id, 'mes' => '2030-01']))
        ->assertInertia(fn (Pagina $pagina) => $pagina
            ->where('calendario.mes', '2027-04')
            ->where('calendario.siguiente', null));
});

test('la pantalla pública no muestra nombres', function () {
    $servicio = consultorioListo();
    Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create([
        'paciente_id' => Paciente::factory()->create(['nombre' => 'Nombre Reservado'])->id,
    ]);

    foreach ([[], ['servicio' => $servicio->id], ['servicio' => $servicio->id, 'dia' => '2027-03-08']] as $consulta) {
        $this->get(route('reservar', $consulta))->assertOk()->assertDontSee('Nombre Reservado');
    }
});

test('una dirección rota no rompe la pantalla', function (array $consulta, string $paso) {
    $servicio = consultorioListo();
    $consulta = array_map(fn ($valor) => $valor === 'SERVICIO' ? $servicio->id : $valor, $consulta);

    $this->get(route('reservar', $consulta))
        ->assertInertia(fn (Pagina $pagina) => $pagina->where('paso', $paso));
})->with([
    [['servicio' => 'x'], 'servicio'],
    [['servicio' => ['1']], 'servicio'],
    [['servicio' => '99999999999999999999'], 'servicio'],
    [['servicio' => '999999'], 'servicio'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-02-31'], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => ['x']], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-07'], 'dia'],
    [['servicio' => 'SERVICIO', 'mes' => '2027-99'], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'hora' => '25:99'], 'hora'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'hora' => '13:00'], 'hora'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'hora' => '09:00', 'paso' => 'codigo'], 'datos'],
]);

test('un servicio apagado no se ofrece', function () {
    consultorioListo();
    $apagado = Servicio::factory()->create(['activo' => false]);

    $this->get(route('reservar', ['servicio' => $apagado->id]))
        ->assertInertia(fn (Pagina $pagina) => $pagina->where('paso', 'servicio')->has('servicios', 1));
});

test('sin odontólogo o sin servicios lo dice claro', function (Closure $preparar) {
    $preparar();

    $this->get(route('reservar'))->assertOk()
        ->assertInertia(fn (Pagina $pagina) => $pagina->where('paso', 'cerrado'));
})->with([
    'sin odontólogo' => fn () => fn () => Servicio::factory()->create(),
    'sin servicios' => fn () => fn () => odontologoConHorario(),
]);

test('el personal va a su inicio', function (string $rol) {
    $this->actingAs(User::factory()->{$rol}()->create())->get(route('reservar'))->assertRedirect(route('inicio'));
})->with(['odontologo', 'administrador']);

test('al ingresar vuelve a lo que estaba reservando', function () {
    $servicio = consultorioListo();
    $user = User::factory()->paciente()->create();
    $eleccion = ['servicio' => $servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00'];

    $this->get(route('reservar', $eleccion))->assertInertia(fn (Pagina $pagina) => $pagina->where('paso', 'datos'));
    $destino = $this->post(route('login'), ['email' => $user->email, 'password' => 'password'])->headers->get('Location');
    parse_str((string) parse_url($destino, PHP_URL_QUERY), $consulta);

    expect(parse_url($destino, PHP_URL_PATH))->toBe('/reservar')
        ->and($consulta)->toEqual($eleccion);
});

test('una cuenta sin verificar primero verifica', function () {
    consultorioListo();
    $user = User::factory()->paciente()->create(['email_verified_at' => null]);

    $this->actingAs($user)->get(route('reservar'))->assertRedirect(route('verification.notice'));
});
