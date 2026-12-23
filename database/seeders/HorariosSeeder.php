<?php

namespace Database\Seeders;

use App\Actions\CargarHorarioInicial;
use App\Models\Odontologo;
use Illuminate\Database\Seeder;

class HorariosSeeder extends Seeder
{
    public function run(CargarHorarioInicial $cargar): void
    {
        Odontologo::doesntHave('horarios')->get()->each(fn (Odontologo $odontologo) => $cargar->handle($odontologo));
    }
}
