<?php

use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Support\Fecha;

if (! app()->environment('recorridos')) {
    throw new RuntimeException('Solo para la base de recorridos.');
}

if (Paciente::where('nombre', 'Paciente Ahora')->exists()) {
    return;
}

$ahora = Fecha::local(now());
$inicio = $ahora->setTime($ahora->hour, $ahora->minute < 30 ? 0 : 30);

foreach ([['Paciente Ahora', $inicio], ['Paciente Anterior', $inicio->subHour()]] as [$nombre, $momento]) {
    Cita::factory()->para(Odontologo::sole(), $momento->format('Y-m-d H:i'))->create([
        'paciente_id' => Paciente::factory()->create(['nombre' => $nombre])->id,
        'servicio_id' => Servicio::where('nombre', 'Consulta')->sole()->id,
    ]);
}
