<?php

namespace App\Notifications;

use App\Actions\PedirCorreoDeAvisos;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ConfirmarCorreoDeAvisos extends Notification
{
    public function __construct(public readonly string $enlace) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Confirma el correo de tus avisos')
            ->line('Pidieron recibir aquí los avisos de citas del consultorio.')
            ->line('Si fuiste tú, confírmalo con la sesión de tu cuenta abierta.')
            ->action('Confirmar correo', $this->enlace)
            ->line('Este enlace vence en '.PedirCorreoDeAvisos::MINUTOS.' minutos.')
            ->line('Si no fuiste tú, no tienes que hacer nada.');
    }
}
