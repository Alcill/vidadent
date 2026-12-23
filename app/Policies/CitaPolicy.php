<?php

namespace App\Policies;

use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\User;

class CitaPolicy
{
    public function create(User $user, Paciente $paciente, Odontologo $odontologo): bool
    {
        return $user->esPaciente()
            ? $paciente->user_id === $user->id
            : $odontologo->user_id === $user->id;
    }
}
