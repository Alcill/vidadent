<?php

namespace App\Http\Resources;

use App\Models\Bloqueo;
use App\Support\Fecha;

class BloqueoResource
{
    /**
     * Los días enteros van sin horas.
     *
     * @return array{id: int, cuando: string, motivo: string|null, primero: string, ultimo: string, horas: array{string, string}|null}
     */
    public static function desde(Bloqueo $bloqueo): array
    {
        $inicio = Fecha::local($bloqueo->inicio);
        $fin = Fecha::local($bloqueo->fin);
        $enteros = $inicio->equalTo($inicio->startOfDay()) && $fin->equalTo($fin->startOfDay());

        return [
            'id' => $bloqueo->id,
            'cuando' => Fecha::rango($inicio, $fin),
            'motivo' => $bloqueo->motivo,
            'primero' => $inicio->toDateString(),
            'ultimo' => $fin->subSecond()->toDateString(),
            'horas' => $enteros ? null : [Fecha::hora($inicio), Fecha::hora($fin)],
        ];
    }
}
