<?php

namespace App\Http\Resources;

use App\Exceptions\ChoqueConCitas;
use App\Models\Cita;
use App\Support\Fecha;

class ChoqueResource
{
    /**
     * @return array{citas: list<array<string, int|string>>}
     */
    public static function desde(ChoqueConCitas $choque): array
    {
        return [
            'citas' => array_values($choque->citas->map(fn (Cita $cita): array => [
                'id' => $cita->id,
                'paciente' => $cita->paciente->nombre,
                'servicio' => $cita->servicio->nombre,
                'cuando' => Fecha::rango($cita->inicio, $cita->fin),
            ])->all()),
        ];
    }
}
