<?php

namespace App\Notifications;

use App\Actions\PedirCambioDeCorreo;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ConfirmarCorreoNuevo extends Notification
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
            ->subject('Confirma tu correo nuevo')
            ->line('Pidieron usar este correo en una cuenta de Vidadent.')
            ->line('Si fuiste tú, confírmalo con la sesión de tu cuenta abierta.')
            ->action('Confirmar correo', $this->enlace)
            ->line('Este enlace vence en '.PedirCambioDeCorreo::MINUTOS.' minutos.')
            ->line('Si no fuiste tú, no tienes que hacer nada.');
    }
}
