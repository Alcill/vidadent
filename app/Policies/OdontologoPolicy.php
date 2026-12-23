<?php

namespace App\Policies;

use App\Models\Odontologo;
use App\Models\User;

class OdontologoPolicy
{
    public function gestionarHorario(User $user, Odontologo $odontologo): bool
    {
        return $odontologo->user_id === $user->id;
    }
}
