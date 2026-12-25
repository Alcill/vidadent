<?php

namespace App\Services;

use App\Models\Cita;
use App\Notifications\CitaCancelada;
use App\Notifications\CitaConfirmada;
use App\Notifications\CitaMovida;
use App\Support\DestinoDeCorreo;
use Carbon\CarbonImmutable;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Notification as Envio;
use Illuminate\Support\Facades\URL;
use Throwable;

class AvisosDeCita
{
    public function confirmada(Cita $cita): bool
    {
        return $this->enviar($cita, new CitaConfirmada($cita, self::enlace($cita)));
    }

    public function cancelada(Cita $cita): bool
    {
        return $this->enviar($cita, new CitaCancelada($cita));
    }

    public function movida(Cita $cita, CarbonImmutable $antes): bool
    {
        return $this->enviar($cita, new CitaMovida($cita, self::enlace($cita), $antes));
    }

    public static function enlace(Cita $cita): string
    {
        return URL::signedRoute('cita.ver', ['cita' => $cita->id]);
    }

    private function enviar(Cita $cita, Notification $aviso): bool
    {
        $correo = $cita->paciente->correoComprobado();

        if ($correo === null || ! DestinoDeCorreo::sale($correo)) {
            return false;
        }

        try {
            Envio::route('mail', $correo)->notify($aviso);
        } catch (Throwable $e) {
            report($e);

            return false;
        }

        return true;
    }
}
