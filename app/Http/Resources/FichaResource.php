<?php

namespace App\Http\Resources;

use App\Models\Paciente;

class FichaResource
{
    /**
     * @return array{id: int, nombre: string, telefono: string}
     */
    public static function desde(Paciente $paciente): array
    {
        return $paciente->only(['id', 'nombre', 'telefono']);
    }
}
