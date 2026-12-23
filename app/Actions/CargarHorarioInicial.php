<?php

namespace App\Actions;

use App\Models\Odontologo;

class CargarHorarioInicial
{
    public function handle(Odontologo $odontologo): void
    {
        if ($odontologo->horarios()->exists()) {
            return;
        }

        foreach (range(1, 6) as $dia) {
            $odontologo->horarios()->create(['dia' => $dia, 'desde' => '08:00', 'hasta' => '12:00']);

            if ($dia <= 5) {
                $odontologo->horarios()->create(['dia' => $dia, 'desde' => '14:00', 'hasta' => '20:00']);
            }
        }
    }
}
