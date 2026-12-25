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
     * @return array{id: int, estado: string, dia: string, hora: string, error: string|null, detenido: bool}
     */
    public static function desde(Aviso $aviso): array
    {
        $momento = $aviso->enviado_en ?? $aviso->creado_en;
        $hora = Fecha::hora($momento);
        $dia = match (true) {
            Fecha::local($momento)->isSameDay(Fecha::hoy()) => 'hoy',
            Fecha::local($momento)->isSameDay(Fecha::hoy()->subDay()) => 'ayer',
            default => 'el '.Fecha::diaCorto($momento),
        };

        return [
            'id' => $aviso->id,
            'estado' => $aviso->estado->value,
            'dia' => $dia,
            'hora' => $hora,
            'error' => $aviso->error,
            'detenido' => $aviso->estado === EstadoAviso::Pendiente
                && $aviso->creado_en < now()->subMinutes(self::MINUTOS_EN_ESPERA),
        ];
    }
}
