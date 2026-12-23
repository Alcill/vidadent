<?php

namespace App\Actions;

use App\Models\Paciente;
use App\Models\User;

class CrearTitular
{
    public function handle(User $user, string $nombre, string $telefono, bool $aceptaMensajes): Paciente
    {
        $paciente = new Paciente(['nombre' => $nombre, 'telefono' => $telefono]);
        $paciente->es_titular = true;
        $paciente->aceptarMensajes($aceptaMensajes);
        $user->pacientes()->save($paciente);

        return $paciente;
    }
}
