<?php

namespace App\Services;

use App\Models\Cita;
use App\Notifications\CitaCancelada;
use App\Notifications\CitaConfirmada;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Notification as Envio;
use Illuminate\Support\Facades\URL;
use Throwable;

class AvisosDeCita
{
    public function confirmada(Cita $cita): void
    {
        $this->enviar($cita, new CitaConfirmada($cita, self::enlace($cita)));
    }

    public function cancelada(Cita $cita): void
    {
        $this->enviar($cita, new CitaCancelada($cita));
    }

    public static function enlace(Cita $cita): string
    {
        return URL::temporarySignedRoute('cita.ver', $cita->inicio, ['cita' => $cita->id]);
    }

    private function enviar(Cita $cita, Notification $aviso): void
    {
        try {
            $correo = $cita->paciente->user->email ?? $cita->paciente->correo;

            if ($correo !== null) {
                Envio::route('mail', $correo)->notify($aviso);
            }
        } catch (Throwable $e) {
            report($e);
        }
    }
}
