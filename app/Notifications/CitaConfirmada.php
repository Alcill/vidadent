<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Services\Consultorio;
use App\Support\Fecha;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

class CitaConfirmada extends Notification
{
    public function __construct(public readonly Cita $cita, public readonly string $enlace) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $horas = config()->integer('vidadent.horas_para_cancelar');
        $direccion = app(Consultorio::class)->contacto()['direccion'];
        $correo = (new MailMessage)
            ->subject('Tu cita está reservada')
            ->line("**{$this->cita->servicio->nombre}**")
            ->line(Str::ucfirst(Fecha::larga($this->cita->inicio)).', a las '.Fecha::hora($this->cita->inicio).'.');

        if ($direccion !== null) {
            $correo->line("Te esperamos en {$direccion}.");
        }

        return $correo
            ->action('Ver mi cita', $this->enlace)
            ->line("Desde ahí puedes cancelarla hasta {$horas} horas antes. No compartas este enlace.");
    }
}
