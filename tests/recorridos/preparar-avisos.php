<?php

use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Support\Fecha;

if (! app()->environment('recorridos')) {
    throw new RuntimeException('Solo para la base de recorridos.');
}

if (User::where('email', 'administrador@example.com')->exists()) {
    return;
}

User::factory()->administrador()->withTwoFactor()->create([
    'name' => 'Administrador de Prueba',
    'email' => 'administrador@example.com',
]);

$odontologo = Odontologo::sole();
$odontologo->forceFill(['correo_avisos' => 'avisos@example.com'])->save();

Cita::factory()->para($odontologo, Fecha::hoy()->toDateString().' 23:30')->create([
    'paciente_id' => Paciente::factory()->create(['nombre' => 'Paciente Lista', 'telefono' => '+59100000055'])->id,
    'servicio_id' => Servicio::where('nombre', 'Consulta')->sole()->id,
]);
