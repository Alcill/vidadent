<?php

use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Notifications\CitaConfirmada;
use Illuminate\Support\Facades\DB;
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

function ocupar(string $dia, string $hora, int $minutos): void
{
    Cita::factory()->para(test()->odontologo, "{$dia} {$hora}", $minutos)->create();
}

function llenarDia(string $dia): void
{
    ocupar($dia, '08:00', 240);
    ocupar($dia, '14:00', 360);
}

function pagina(array $consulta = []): array
{
    return test()->get(route('reservar', $consulta))->assertOk()->inertiaProps();
}

test('con cuenta se agenda con un toque y llega el correo', function () {
    $servicio = consultorioListo();
    $user = User::factory()->paciente()->create();
    $eleccion = ['servicio' => $servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00'];

    $this->actingAs($user)->get(route('reservar', $eleccion))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('paso', 'datos')
        ->where('persona', $user->titular->nombre)
        ->where('datos', null));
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
    ocupar('2027-03-08', '09:00', 30);

    $this->actingAs(User::factory()->paciente()->create())
        ->post(route('reservar.confirmar', ['servicio' => $servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00']))
        ->assertRedirect(route('reservar', ['servicio' => $servicio->id, 'dia' => '2027-03-08']))
        ->assertSessionHas('error', 'Esa hora se acaba de ocupar.');

    expect(Cita::count())->toBe(1);
});

test('con cuenta y el tope lleno lo dice antes de empezar', function () {
    consultorioListo();
    $user = User::factory()->paciente()->create();

    foreach (['09:00', '10:00'] as $hora) {
        Cita::factory()->para($this->odontologo, "2027-03-08 {$hora}")->create(['paciente_id' => $user->titular->id]);
    }

    $this->actingAs($user);
    expect(pagina()['paso'])->toBe('tope');
});

test('abre en el día con Consulta marcada', function () {
    Servicio::factory()->create(['nombre' => 'Curación', 'duracion_minutos' => 30]);
    $consulta = consultorioListo();
    $consulta->update(['duracion_minutos' => 60]);
    $pagina = pagina();

    expect($pagina['paso'])->toBe('dia')
        ->and($pagina['eleccion'])->toBe(['servicio' => $consulta->id, 'dia' => null, 'hora' => null])
        ->and(array_column($pagina['servicios'], 'nombre'))->toBe(['Consulta', 'Curación']);
});

test('sin Consulta marca el primero', function () {
    consultorioListo()->update(['nombre' => 'Limpieza']);
    Servicio::factory()->create(['nombre' => 'Curación', 'duracion_minutos' => 60]);

    expect(pagina()['servicios'][0]['nombre'])->toBe('Limpieza')
        ->and(pagina()['eleccion']['servicio'])->toBe(pagina()['servicios'][0]['id']);
});

test('propone la primera hora desde las nueve', function (string $dia, array $ocupadas, string $hora) {
    $servicio = consultorioListo();

    foreach ($ocupadas as [$inicio, $minutos]) {
        ocupar($dia, $inicio, $minutos);
    }

    $pagina = pagina(['servicio' => $servicio->id, 'dia' => $dia]);
    expect($pagina['paso'])->toBe('hora')->and($pagina['eleccion']['hora'])->toBe($hora);
})->with([
    '09:00 libre' => ['2027-03-08', [], '09:00'],
    '09:00 ocupada' => ['2027-03-08', [['09:00', 30]], '09:30'],
    'sábado' => ['2027-03-06', [['09:00', 60]], '10:00'],
    'solo antes de las nueve' => ['2027-03-06', [['08:30', 210]], '08:00'],
    'solo la tarde' => ['2027-03-08', [['08:00', 240]], '14:00'],
]);

test('lo más pronto salta días cerrados, bloqueados y llenos', function () {
    $this->travelTo(enBolivia('2027-03-06 10:00'));
    $servicio = consultorioListo();
    Bloqueo::forceCreate(['odontologo_id' => $this->odontologo->id, 'inicio' => enBolivia('2027-03-08 00:00'), 'fin' => enBolivia('2027-03-09 00:00')]);
    llenarDia('2027-03-09');
    ocupar('2027-03-10', '09:00', 30);

    expect(pagina(['servicio' => $servicio->id])['pronto'])->toBe(['dia' => '2027-03-10', 'hora' => '09:30']);
});

test('lo más pronto cambia con el servicio', function () {
    $consulta = consultorioListo();
    $larga = Servicio::factory()->create(['nombre' => 'Endodoncia', 'duracion_minutos' => 120]);
    ocupar('2027-03-02', '08:00', 210);
    ocupar('2027-03-02', '14:30', 330);

    expect(pagina(['servicio' => $consulta->id])['pronto'])->toBe(['dia' => '2027-03-02', 'hora' => '11:30'])
        ->and(pagina(['servicio' => $larga->id])['pronto'])->toBe(['dia' => '2027-03-03', 'hora' => '09:00']);
});

test('lo más pronto no ofrece nada si todo está bloqueado', function () {
    $servicio = consultorioListo();
    Bloqueo::forceCreate(['odontologo_id' => $this->odontologo->id, 'inicio' => enBolivia('2027-03-01 00:00'), 'fin' => enBolivia('2027-06-01 00:00')]);

    expect(pagina(['servicio' => $servicio->id])['pronto'])->toBeNull();
});

test('son cinco semanas corridas, también en fin de año', function (string $hoy, string $primero, string $ultimo) {
    $this->travelTo(enBolivia("{$hoy} 10:00"));
    consultorioListo();
    $dias = array_column(pagina()['calendario']['dias'], 'fecha');

    expect($dias)->toHaveCount(35)
        ->and($dias[0])->toBe($primero)
        ->and(end($dias))->toBe($ultimo)
        ->and(array_unique($dias))->toHaveCount(35);
})->with([
    'fin de año' => ['2026-12-23', '2026-12-21', '2027-01-24'],
    'cruce de mes' => ['2027-02-28', '2027-02-22', '2027-03-28'],
    'un lunes' => ['2027-03-01', '2027-03-01', '2027-04-04'],
]);

test('las flechas llegan hasta el último día permitido', function () {
    $this->travelTo(enBolivia('2026-12-23 10:00'));
    $servicio = consultorioListo();
    $primera = pagina(['servicio' => $servicio->id])['calendario'];
    $segunda = pagina(['servicio' => $servicio->id, 'pagina' => 2])['calendario'];
    $estados = array_column($segunda['dias'], 'estado', 'fecha');

    expect([$primera['anterior'], $primera['siguiente']])->toBe([null, 2])
        ->and([$segunda['anterior'], $segunda['siguiente']])->toBe([1, null])
        ->and($segunda['dias'][0]['fecha'])->toBe('2027-01-25')
        ->and($estados['2027-02-20'])->toBe('libre')
        ->and($estados['2027-02-22'])->toBe('fuera')
        ->and(pagina(['servicio' => $servicio->id, 'pagina' => 99])['calendario'])->toEqual($segunda);
});

test('el calendario pinta cada día según lo ocupado', function () {
    consultorioListo();
    ocupar('2027-03-08', '08:00', 240);
    ocupar('2027-03-08', '14:00', 30);
    ocupar('2027-03-09', '08:00', 240);
    ocupar('2027-03-09', '14:00', 60);
    llenarDia('2027-03-10');
    $estados = array_column(pagina()['calendario']['dias'], 'estado', 'fecha');

    expect(array_intersect_key($estados, array_flip(['2027-03-01', '2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10'])))->toBe([
        '2027-03-01' => 'fuera',
        '2027-03-07' => 'cerrado',
        '2027-03-08' => 'libre',
        '2027-03-09' => 'pocas',
        '2027-03-10' => 'lleno',
    ]);
});

test('las consultas del calendario no crecen con las citas', function () {
    consultorioListo();
    $contar = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        pagina();
        DB::disableQueryLog();

        return count(DB::getQueryLog());
    };
    $contar();
    $sinCitas = $contar();

    foreach (range(2, 6) as $dia) {
        foreach (range(8, 11) as $hora) {
            ocupar("2027-03-0{$dia}", sprintf('%02d:00', $hora), 30);
        }
    }

    expect($contar())->toBe($sinCitas)->toBeLessThan(16);
});

test('la pantalla pública no muestra nombres', function () {
    $servicio = consultorioListo();
    Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create([
        'paciente_id' => Paciente::factory()->create(['nombre' => 'Nombre Reservado'])->id,
    ]);

    foreach ([[], ['servicio' => $servicio->id], ['servicio' => $servicio->id, 'dia' => '2027-03-08', 'paso' => 'horas']] as $consulta) {
        $this->get(route('reservar', $consulta))->assertOk()->assertDontSee('Nombre Reservado');
    }
});

test('una dirección rota no rompe la pantalla', function (array $consulta, string $paso) {
    $servicio = consultorioListo();
    $consulta = array_map(fn ($valor) => $valor === 'SERVICIO' ? $servicio->id : $valor, $consulta);

    expect(pagina($consulta)['paso'])->toBe($paso);
})->with([
    [['servicio' => 'x'], 'dia'],
    [['servicio' => ['1']], 'dia'],
    [['servicio' => '99999999999999999999'], 'dia'],
    [['servicio' => '999999', 'dia' => '2027-03-08'], 'dia'],
    [['dia' => '2027-03-08'], 'hora'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-02-31'], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => ['x']], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-07'], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-01'], 'dia'],
    [['servicio' => 'SERVICIO', 'pagina' => '-4'], 'dia'],
    [['servicio' => 'SERVICIO', 'pagina' => ['x']], 'dia'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'hora' => '25:99'], 'hora'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'hora' => '13:00'], 'hora'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'paso' => 'horas'], 'horas'],
    [['servicio' => 'SERVICIO', 'dia' => '2027-03-08', 'hora' => '09:00', 'paso' => 'codigo'], 'datos'],
]);

test('un servicio apagado no se ofrece', function () {
    $consulta = consultorioListo();
    $apagado = Servicio::factory()->create(['activo' => false]);
    $pagina = pagina(['servicio' => $apagado->id]);

    expect($pagina['servicios'])->toHaveCount(1)->and($pagina['eleccion']['servicio'])->toBe($consulta->id);
});

test('sin odontólogo o sin servicios lo dice claro', function (Closure $preparar) {
    $preparar();

    expect(pagina()['paso'])->toBe('cerrado');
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

    expect(pagina($eleccion)['paso'])->toBe('datos');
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
