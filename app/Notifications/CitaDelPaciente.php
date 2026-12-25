<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Support\Fecha;
use Illuminate\Notifications\Messages\MailMessage;

class CitaDelPaciente extends CorreoDeCita
{
    public function __construct(Cita $cita, public readonly bool $cancelada)
    {
        parent::__construct($cita);
    }

    public function toMail(object $notifiable): MailMessage
    {
        $titulo = $this->cancelada ? 'Cita cancelada' : 'Nueva cita';

        return $this->correo(
            titulo: $titulo,
            accion: 'Ver la cita',
            enlace: route('agenda', [
                'dia' => Fecha::local($this->cita->inicio)->toDateString(),
                'cita' => $this->cita->id,
            ]),
            asunto: "{$titulo}, ".Fecha::diaCorto($this->cita->inicio).' a las '.Fecha::hora($this->cita->inicio),
            paciente: $this->cita->paciente->nombre,
        );
    }
}
