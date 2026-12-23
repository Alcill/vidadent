<?php

use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Support\Fecha;
use Database\Seeders\DatabaseSeeder;

if (! app()->environment('recorridos')) {
    throw new RuntimeException('Solo para la base de recorridos.');
}

$odontologo = User::factory()->odontologo()->create([
    'name' => 'Odontólogo de Prueba',
    'email' => 'odontologo@example.com',
])->odontologo;

app(DatabaseSeeder::class)->setContainer(app())->__invoke();

$lunes = Fecha::hoy()->addDays(7)->startOfWeek();

foreach ([['Paciente Uno', 0, '09:00', 'Curación', 60], ['Paciente Dos', 1, '15:00', 'Consulta', 30]] as [$nombre, $dias, $hora, $servicio, $minutos]) {
    Cita::factory()->para($odontologo, $lunes->addDays($dias)->toDateString().' '.$hora, $minutos)->create([
        'paciente_id' => Paciente::factory()->create(['nombre' => $nombre])->id,
        'servicio_id' => Servicio::where('nombre', $servicio)->sole()->id,
    ]);
}
