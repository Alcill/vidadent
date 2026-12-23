<?php

namespace App\Policies;

use App\Enums\Rol;
use App\Models\Paciente;
use App\Models\User;

class PacientePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->rol === Rol::Odontologo;
    }

    public function create(User $user): bool
    {
        return $user->rol === Rol::Odontologo;
    }

    public function view(User $user, Paciente $paciente): bool
    {
        return $this->esSuyo($user, $paciente);
    }

    public function update(User $user, Paciente $paciente): bool
    {
        return $this->esSuyo($user, $paciente);
    }

    private function esSuyo(User $user, Paciente $paciente): bool
    {
        return $user->esPaciente() && $paciente->user_id === $user->id;
    }
}
