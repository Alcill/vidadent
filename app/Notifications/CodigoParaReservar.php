<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class CodigoParaReservar extends Notification
{
    public function __construct(public readonly string $codigo) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Tu código para reservar')
            ->line('Escribe este código en la página donde estás reservando.')
            ->line("# {$this->codigo}")
            ->line('Vence en '.config()->integer('vidadent.codigo_minutos').' minutos y sirve una sola vez.')
            ->line('Si no estás reservando una cita, no tienes que hacer nada.');
    }
}
