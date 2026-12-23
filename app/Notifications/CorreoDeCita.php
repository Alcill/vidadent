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
    protected function correo(string $titulo, string $accion, string $enlace, array $antes = [], array $lineas = [], array $despues = []): MailMessage
    {
        $inicio = Fecha::local($this->cita->inicio)->settings(['locale' => 'es']);

        return (new MailMessage)->subject($titulo)->action($accion, $enlace)->markdown('correos.cita', [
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
