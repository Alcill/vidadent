<?php

namespace App\Support;

use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;

class CandadosDeCita
{
    /**
     * Siempre en este orden.
     *
     * @return array{Paciente, Servicio}
     */
    public static function tomar(Paciente $paciente, int $odontologo, int $servicio): array
    {
        CandadoDePersona::tomar($paciente);
        $paciente = Paciente::whereKey($paciente->id)->lockForUpdate()->firstOrFail();
        Odontologo::whereKey($odontologo)->sharedLock()->firstOrFail();

        return [$paciente, Servicio::whereKey($servicio)->sharedLock()->firstOrFail()];
    }
}
