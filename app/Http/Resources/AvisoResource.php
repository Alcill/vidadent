<?php

namespace App\Http\Resources;

use App\Enums\EstadoAviso;
use App\Models\Aviso;
use App\Support\Fecha;

class AvisoResource
{
    private const MINUTOS_EN_ESPERA = 3;

    /**
     * Nada de citas ni pacientes.
     *
     * @return array{id: int, estado: string, cuando: string, error: string|null, detenido: bool}
     */
    public static function desde(Aviso $aviso): array
    {
        $momento = $aviso->enviado_en ?? $aviso->creado_en;
        $dia = Fecha::local($momento);
        $hora = Fecha::hora($momento);

        return [
            'id' => $aviso->id,
            'estado' => $aviso->estado->value,
            'cuando' => match (true) {
                $dia->isSameDay(Fecha::hoy()) => "hoy a las {$hora}",
                $dia->isSameDay(Fecha::hoy()->subDay()) => "ayer a las {$hora}",
                default => 'el '.Fecha::diaCorto($momento)." a las {$hora}",
            },
            'error' => $aviso->error,
            'detenido' => $aviso->estado === EstadoAviso::Pendiente
                && $aviso->creado_en < now()->subMinutes(self::MINUTOS_EN_ESPERA),
        ];
    }
}
