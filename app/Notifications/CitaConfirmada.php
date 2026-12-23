<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Services\Consultorio;
use Illuminate\Notifications\Messages\MailMessage;

class CitaConfirmada extends CorreoDeCita
{
    public function __construct(Cita $cita, public readonly string $enlace)
    {
        parent::__construct($cita);
    }

    public function toMail(object $notifiable): MailMessage
    {
        return $this->conEnlace('Tu cita está reservada');
    }

    /**
     * @param  list<string>  $antes
     */
    protected function conEnlace(string $titulo, array $antes = []): MailMessage
    {
        $horas = config()->integer('vidadent.horas_para_cancelar');
        $direccion = app(Consultorio::class)->contacto()['direccion'];

        return $this->correo(
            titulo: $titulo,
            accion: 'Ver mi cita',
            enlace: $this->enlace,
            antes: $antes,
            lineas: $direccion === null ? [] : ["Te esperamos en {$direccion}."],
            despues: ["Desde ahí puedes cancelarla hasta {$horas} horas antes. No compartas este enlace."],
        );
    }
}
