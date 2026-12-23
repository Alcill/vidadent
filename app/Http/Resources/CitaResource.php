<?php

namespace App\Http\Resources;

use App\Models\Cita;
use App\Support\Fecha;

class CitaResource
{
    /**
     * @return array<string, mixed>
     */
    public static function desde(Cita $cita): array
    {
        return [
            'id' => $cita->id,
            'servicio' => $cita->servicio->nombre,
            'duracion' => (int) $cita->inicio->diffInMinutes($cita->fin),
            'paciente' => $cita->paciente->nombre,
            'dia' => Fecha::local($cita->inicio)->toDateString(),
            'hora' => Fecha::hora($cita->inicio),
            'estado' => $cita->estado->value,
            'sePuedeCancelar' => $cita->sePuedeCancelar(),
            'yaPaso' => $cita->inicio <= now(),
        ];
    }
}
