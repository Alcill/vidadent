<?php

use App\Actions\CancelarCita;
use App\Actions\CrearBloqueo;
use App\Actions\MoverCita;
use App\Actions\ReservarCita;
use App\Actions\ReservarSinCuenta;
use App\Models\Aviso;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Services\AvisosDelOdontologo;
use App\Services\CarteroDeAvisos;
use App\Support\DatosDeInvitado;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

/** @var array{accion: string, numero: int, encuentro: string, paciente?: int, autor?: int, odontologo: int, servicio?: int, cita?: int, aviso?: int, ahora?: string, nombre?: string, inicio: string} $datos */
$datos = json_decode($argv[1], true, flags: JSON_THROW_ON_ERROR);

$esperar = function () use ($datos): void {
    touch("{$datos['encuentro']}/{$datos['numero']}");

    for ($i = 0; $i < 150 && count(glob("{$datos['encuentro']}/*") ?: []) < 2; $i++) {
        usleep(10_000);
    }
};

Cita::creating($esperar);
Cita::updating($esperar);
Bloqueo::creating($esperar);
Aviso::creating($esperar);

$odontologo = Odontologo::findOrFail($datos['odontologo']);
$inicio = CarbonImmutable::parse($datos['inicio']);

if (isset($datos['ahora'])) {
    CarbonImmutable::setTestNow($datos['ahora']);
}

if ($datos['accion'] === 'repartir') {
    $esperar();
}

try {
    match ($datos['accion']) {
        'bloquear' => app(CrearBloqueo::class)->handle($odontologo, $inicio, $inicio->addHour(), null),
        'cancelar' => app(CancelarCita::class)->handle(Cita::findOrFail($datos['cita']), null),
        'lista' => app(AvisosDelOdontologo::class)->listaDeLaManana() ?: throw new RuntimeException('ya estaba'),
        'repartir' => app(CarteroDeAvisos::class)->enviar($datos['aviso']) ?: throw new RuntimeException('ya estaba'),
        'mover' => app(MoverCita::class)->handle(Cita::findOrFail($datos['cita']), $inicio, $odontologo->user),
        'sin-cuenta' => app(ReservarSinCuenta::class)->handle(
            new DatosDeInvitado($datos['nombre'], '+59100000000'),
            $odontologo,
            Servicio::findOrFail($datos['servicio']),
            $inicio,
        ),
        default => app(ReservarCita::class)->handle(
            Paciente::findOrFail($datos['paciente']),
            $odontologo,
            Servicio::findOrFail($datos['servicio']),
            $inicio,
            User::findOrFail($datos['autor']),
        ),
    };

    echo 'entró';
} catch (Throwable $e) {
    echo $e::class.'|'.$e->getMessage();
}
