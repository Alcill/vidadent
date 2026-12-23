<?php

namespace App\Policies;

use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\User;

class CitaPolicy
{
    public function cancel(User $user, Cita $cita): bool
    {
        return $user->esPaciente()
            ? $cita->paciente->user_id === $user->id
            : $this->gestionar($user, $cita);
    }

    public function gestionar(User $user, Cita $cita): bool
    {
        return $user->odontologo?->id === $cita->odontologo_id;
    }

    public function create(User $user, Paciente $paciente, Odontologo $odontologo): bool
    {
        return $user->esPaciente()
            ? $paciente->user_id === $user->id
            : $odontologo->user_id === $user->id;
    }
}
