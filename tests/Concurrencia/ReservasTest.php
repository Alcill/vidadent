<?php

use App\Enums\EstadoAviso;
use App\Enums\EstadoCita;
use App\Enums\TipoAviso;
use App\Exceptions\CancelacionRechazada;
use App\Exceptions\ChoqueConCitas;
use App\Exceptions\HoraOcupada;
use App\Exceptions\ReservaRechazada;
use App\Exceptions\TopeDeCitas;
use App\Models\Aviso;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Support\Fecha;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

beforeEach(function () {
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['duracion_minutos' => 60]);
    $this->lunes = Fecha::hoy()->addDays(7)->startOfWeek();
});

/**
 * @param  list<array<string, mixed>>  $pedidos
 * @return list<string>
 */
function aLaVez(array $pedidos): array
{
    $encuentro = sys_get_temp_dir().'/vidadent-'.Str::random(12);
    File::makeDirectory($encuentro);

    $procesos = array_map(function (array $pedido, int $numero) use ($encuentro): Process {
        $proceso = new Process([PHP_BINARY, __DIR__.'/proceso.php', (string) json_encode([
            'accion' => 'reservar',
            'numero' => $numero,
            'encuentro' => $encuentro,
            'odontologo' => test()->odontologo->id,
            'servicio' => test()->servicio->id,
            ...$pedido,
        ])]);
        $proceso->start();

        return $proceso;
    }, $pedidos, array_keys($pedidos));

    $salidas = array_map(function (Process $proceso): string {
        $proceso->wait();

        return $proceso->getOutput().$proceso->getErrorOutput();
    }, $procesos);

    File::deleteDirectory($encuentro);
    sort($salidas);

    return $salidas;
}

function pedido(User $user, string $inicio): array
{
    return ['paciente' => $user->titular->id, 'autor' => $user->id, 'inicio' => $inicio];
}

test('dos reservas a la vez para la misma hora, entra una', function () {
    [$ana, $luz] = User::factory()->count(2)->paciente()->create();
    $inicio = $this->lunes->setTime(9, 0)->toIso8601String();

    $salidas = aLaVez([pedido($ana, $inicio), pedido($luz, $inicio)]);

    expect($salidas)->toBe([HoraOcupada::class.'|Esa hora se acaba de ocupar.', 'entró'])
        ->and(Cita::count())->toBe(1);
});

test('dos reservas a la vez que se cruzan a medias, entra una', function () {
    [$ana, $luz] = User::factory()->count(2)->paciente()->create();

    $salidas = aLaVez([
        pedido($ana, $this->lunes->setTime(9, 0)->toIso8601String()),
        pedido($luz, $this->lunes->setTime(9, 30)->toIso8601String()),
    ]);

    expect($salidas[0])->toStartWith(HoraOcupada::class)
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::count())->toBe(1);
});

test('dos pedidos a la vez del mismo paciente no pasan el tope', function () {
    $user = User::factory()->paciente()->create();
    Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 17:00')->create(['paciente_id' => $user->titular->id]);

    $salidas = aLaVez([
        pedido($user, $this->lunes->setTime(9, 0)->toIso8601String()),
        pedido($user, $this->lunes->setTime(15, 0)->toIso8601String()),
    ]);

    expect($salidas[0])->toStartWith(TopeDeCitas::class.'|Ya tienes 2 citas pendientes.')
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::count())->toBe(2);
});

test('dos pedidos sin cuenta a la vez con el mismo celular no pasan el tope', function () {
    $ficha = Paciente::factory()->create(['nombre' => 'Persona Cero']);
    Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 17:00')->create(['paciente_id' => $ficha->id]);
    $sinCuenta = fn (string $nombre, int $hora): array => [
        'accion' => 'sin-cuenta',
        'nombre' => $nombre,
        'inicio' => $this->lunes->setTime($hora, 0)->toIso8601String(),
    ];

    $salidas = aLaVez([$sinCuenta('Persona Uno', 9), $sinCuenta('Persona Dos', 15)]);

    expect($salidas[0])->toStartWith(TopeDeCitas::class)
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::count())->toBe(2)
        ->and(Paciente::where('telefono', '+59100000000')->count())->toBe(2);
});

test('cancelar la misma cita dos veces a la vez, cuenta una', function () {
    $user = User::factory()->paciente()->create();
    $cita = Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 09:00')->create(['paciente_id' => $user->titular->id]);
    $cancelar = ['accion' => 'cancelar', 'cita' => $cita->id, 'inicio' => $cita->inicio->toIso8601String()];

    $salidas = aLaVez([$cancelar, $cancelar]);

    expect($salidas)->toBe([CancelacionRechazada::class.'|Esa cita ya estaba cancelada.', 'entró'])
        ->and(HistorialCita::where('accion', 'cancelada')->count())->toBe(1);
});

test('un bloqueo y una reserva a la vez no se pisan sin aviso', function () {
    $user = User::factory()->paciente()->create();
    $inicio = $this->lunes->setTime(9, 0)->toIso8601String();

    $salidas = aLaVez([pedido($user, $inicio), ['accion' => 'bloquear', 'inicio' => $inicio]]);

    expect($salidas[0])->toStartWith(Bloqueo::count() === 1 ? ReservaRechazada::class : ChoqueConCitas::class)
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::count() + Bloqueo::count())->toBe(1);
});

test('mover y reservar a la vez la misma hora, entra una', function () {
    $user = User::factory()->paciente()->create();
    $cita = Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 15:00', 60)->create(['servicio_id' => $this->servicio->id]);
    $inicio = $this->lunes->setTime(9, 0)->toIso8601String();

    $salidas = aLaVez([pedido($user, $inicio), ['accion' => 'mover', 'cita' => $cita->id, 'inicio' => $inicio]]);

    expect($salidas[0])->toStartWith(HoraOcupada::class)
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::where('inicio', $this->lunes->setTime(9, 0)->utc())->count())->toBe(1);
});

test('mover y cancelar a la vez no se traban ni se contradicen', function () {
    $cita = Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 15:00', 60)->create(['servicio_id' => $this->servicio->id]);

    $salidas = aLaVez([
        ['accion' => 'mover', 'cita' => $cita->id, 'inicio' => $this->lunes->setTime(9, 0)->toIso8601String()],
        ['accion' => 'cancelar', 'cita' => $cita->id, 'inicio' => $cita->inicio->toIso8601String()],
    ]);

    $pasos = HistorialCita::orderBy('id')->pluck('accion')->all();
    expect($cita->refresh()->estado)->toBe(EstadoCita::Cancelada)
        ->and($pasos)->toBeIn([['cancelada'], ['movida', 'cancelada']])
        ->and($salidas)->toBe($pasos === ['cancelada']
            ? [ReservaRechazada::class.'|Esa cita ya estaba cancelada.', 'entró']
            : ['entró', 'entró']);
});

test('dos citas que cambian de hora entre sí a la vez no se cruzan', function () {
    $crear = fn (string $hora): Cita => Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' '.$hora, 60)->create(['servicio_id' => $this->servicio->id]);
    [$una, $otra] = [$crear('09:00'), $crear('15:00')];
    $destino = $this->lunes->setTime(17, 0)->toIso8601String();

    $salidas = aLaVez([
        ['accion' => 'mover', 'cita' => $una->id, 'inicio' => $destino],
        ['accion' => 'mover', 'cita' => $otra->id, 'inicio' => $destino],
    ]);

    expect($salidas[0])->toStartWith(HoraOcupada::class)->and($salidas[1])->toBe('entró');
});

test('la lista de la mañana con dos procesos a la vez sale una vez', function () {
    Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 09:00')->create();
    $lista = ['accion' => 'lista', 'inicio' => $this->lunes->toIso8601String(), 'ahora' => $this->lunes->setTime(7, 0)->toIso8601String()];

    $salidas = aLaVez([$lista, $lista]);

    expect($salidas)->toBe([RuntimeException::class.'|ya estaba', 'entró'])
        ->and(Aviso::sole()->only(['estado', 'intentos']))->toBe(['estado' => EstadoAviso::Enviado, 'intentos' => 1]);
});

test('el mismo aviso en dos colas a la vez sale una vez', function () {
    $cita = Cita::factory()->para($this->odontologo, $this->lunes->toDateString().' 09:00')->create();
    $aviso = Aviso::forceCreate(['odontologo_id' => $this->odontologo->id, 'cita_id' => $cita->id, 'tipo' => TipoAviso::Reserva, 'clave' => 'reserva:1', 'creado_en' => now()]);
    $repartir = ['accion' => 'repartir', 'aviso' => $aviso->id, 'inicio' => $cita->inicio->toIso8601String()];

    $salidas = aLaVez([$repartir, $repartir]);

    expect($salidas)->toBe([RuntimeException::class.'|ya estaba', 'entró'])
        ->and($aviso->refresh()->intentos)->toBe(1);
});
