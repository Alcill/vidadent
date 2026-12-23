<?php

use App\Exceptions\ChoqueConCitas;
use App\Exceptions\HoraOcupada;
use App\Exceptions\ReservaRechazada;
use App\Models\Bloqueo;
use App\Models\Cita;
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

    expect($salidas)->toBe([HoraOcupada::class.'|Esa hora se acaba de ocupar. Elige otra.', 'entró'])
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

    expect($salidas[0])->toStartWith(ReservaRechazada::class.'|Ya tienes 2 citas pendientes.')
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::count())->toBe(2);
});

test('un bloqueo y una reserva a la vez no se pisan sin aviso', function () {
    $user = User::factory()->paciente()->create();
    $inicio = $this->lunes->setTime(9, 0)->toIso8601String();

    $salidas = aLaVez([pedido($user, $inicio), ['accion' => 'bloquear', 'inicio' => $inicio]]);

    expect($salidas[0])->toStartWith(Bloqueo::count() === 1 ? ReservaRechazada::class : ChoqueConCitas::class)
        ->and($salidas[1])->toBe('entró')
        ->and(Cita::count() + Bloqueo::count())->toBe(1);
});
