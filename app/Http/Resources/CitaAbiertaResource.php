<?php

namespace App\Http\Resources;

use App\Enums\EstadoCita;
use App\Models\Cita;
use App\Support\Fecha;
use App\Support\HistorialEnFrases;
use App\Support\MensajeDeWhatsapp;

class CitaAbiertaResource
{
    /**
     * @return array<string, mixed>
     */
    public static function desde(Cita $cita): array
    {
        $creador = $cita->creador;

        return [
            'id' => $cita->id,
            'paciente' => $cita->paciente->nombre,
            'telefono' => $cita->paciente->telefono,
            'servicio' => $cita->servicio->nombre,
            'dia' => Fecha::local($cita->inicio)->toDateString(),
            'inicio' => Fecha::minuto($cita->inicio),
            'fin' => Fecha::minuto($cita->inicio) + $cita->minutos(),
            'estado' => $cita->estado->value,
            'reservadaPor' => match (true) {
                $creador === null => 'El paciente, sin cuenta',
                $creador->esPaciente() => 'El paciente, con su cuenta',
                default => 'El odontólogo',
            },
            'whatsapp' => MensajeDeWhatsapp::deLaCita($cita),
            'sePuedeCambiar' => $cita->porEmpezar(),
            'sePuedeMarcar' => $cita->estado !== EstadoCita::Cancelada && $cita->inicio <= now(),
            'historial' => HistorialEnFrases::de($cita->historial),
        ];
    }
}
