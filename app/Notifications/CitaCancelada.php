<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Support\Fecha;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class CitaCancelada extends Notification
{
    public function __construct(public readonly Cita $cita) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Cancelamos tu cita')
            ->line("Era {$this->cita->servicio->nombre}, el ".Fecha::larga($this->cita->inicio).', a las '.Fecha::hora($this->cita->inicio).'.')
            ->line('La hora quedó libre. Puedes reservar otra cuando quieras.')
            ->action('Reservar otra cita', route('reservar'));
    }
}
