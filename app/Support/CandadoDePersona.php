<?php

namespace App\Support;

use App\Models\Paciente;
use Illuminate\Support\Facades\DB;

class CandadoDePersona
{
    public static function tomar(Paciente $paciente): void
    {
        match (true) {
            $paciente->user_id !== null => self::esperar("cuenta:{$paciente->user_id}"),
            $paciente->correo !== null => self::porCorreo($paciente->correo),
            default => null,
        };
    }

    public static function porCorreo(string $correo): void
    {
        self::esperar("correo:{$correo}");
    }

    private static function esperar(string $clave): void
    {
        DB::select('select pg_advisory_xact_lock(hashtextextended(?, 0))', [$clave]);
    }
}
