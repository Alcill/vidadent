<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class CambioDeCorreoDeAvisos extends Notification
{
    public function __construct(public readonly string $correoNuevo) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Pidieron cambiar el correo de tus avisos')
            ->line("Los avisos de citas llegarían a {$this->correoNuevo}.")
            ->line('Hasta que se confirme, siguen llegando donde siempre.')
            ->line('Si no fuiste tú, cambia tu contraseña. Eso anula el pedido y cierra las demás sesiones.')
            ->action('Ir a Mi cuenta', route('mi-cuenta'));
    }
}
