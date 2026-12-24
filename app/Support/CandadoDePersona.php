<?php

namespace App\Support;

use App\Models\Paciente;
use Illuminate\Support\Facades\DB;

class CandadoDePersona
{
    public static function tomar(Paciente $paciente): void
    {
        $paciente->user_id === null
            ? self::porTelefono($paciente->telefono)
            : self::esperar("cuenta:{$paciente->user_id}");
    }

    public static function porTelefono(string $telefono): void
    {
        self::esperar("telefono:{$telefono}");
    }

    private static function esperar(string $clave): void
    {
        DB::select('select pg_advisory_xact_lock(hashtextextended(?, 0))', [$clave]);
    }
}
