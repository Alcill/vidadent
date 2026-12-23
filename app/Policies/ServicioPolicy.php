<?php

namespace App\Policies;

use App\Enums\Rol;
use App\Models\Servicio;
use App\Models\User;

class ServicioPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->rol === Rol::Odontologo;
    }

    public function create(User $user): bool
    {
        return $user->rol === Rol::Odontologo;
    }

    public function update(User $user, Servicio $servicio): bool
    {
        return $user->rol === Rol::Odontologo;
    }
}
