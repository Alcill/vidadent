<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Support\Fecha;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

abstract class CorreoDeCita extends Notification
{
    public function __construct(public readonly Cita $cita) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * @param  list<string>  $antes
     * @param  list<string>  $lineas
     * @param  list<string>  $despues
     */
    protected function correo(string $titulo, string $accion, string $enlace, array $antes = [], array $lineas = [], array $despues = [], ?string $asunto = null, ?string $paciente = null): MailMessage
    {
        $inicio = Fecha::local($this->cita->inicio)->settings(['locale' => 'es']);

        return (new MailMessage)->subject($asunto ?? $titulo)->action($accion, $enlace)->markdown('correos.cita', [
            'titulo' => $titulo,
            'paciente' => $paciente,
            'antes' => $antes,
            'lineas' => $lineas,
            'despues' => $despues,
            'servicio' => $this->cita->servicio->nombre,
            'numero' => $inicio->day,
            'semana' => Str::ucfirst($inicio->isoFormat('dddd')),
            'mes' => $inicio->isoFormat('MMMM [de] YYYY'),
            'hora' => $inicio->format('H:i'),
        ]);
    }
}
