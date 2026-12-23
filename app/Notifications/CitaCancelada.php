<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

class CitaCancelada extends CorreoDeCita
{
    public function toMail(object $notifiable): MailMessage
    {
        return $this->correo(
            titulo: 'Cancelamos tu cita',
            accion: 'Reservar otra cita',
            enlace: route('reservar'),
            antes: ['Esta es la cita que ya no va.'],
            lineas: ['Puedes reservar otra cuando quieras.'],
        );
    }
}
