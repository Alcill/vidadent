<?php

namespace Database\Seeders;

use App\Models\Servicio;
use Illuminate\Database\Seeder;

class ServiciosSeeder extends Seeder
{
    private const INICIALES = [
        'Consulta' => 30,
        'Limpieza' => 30,
        'Curación' => 60,
        'Extracción' => 60,
        'Endodoncia' => 90,
    ];

    public function run(): void
    {
        if (Servicio::exists()) {
            return;
        }

        foreach (self::INICIALES as $nombre => $minutos) {
            Servicio::create(['nombre' => $nombre, 'duracion_minutos' => $minutos]);
        }
    }
}
