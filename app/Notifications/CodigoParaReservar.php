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
            ->markdown('correos.codigo', [
                'codigo' => $this->codigo,
                'minutos' => config()->integer('vidadent.codigo_minutos'),
            ]);
    }
}
