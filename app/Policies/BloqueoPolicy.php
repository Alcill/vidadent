<?php

namespace App\Policies;

use App\Models\Bloqueo;
use App\Models\User;

class BloqueoPolicy
{
    public function delete(User $user, Bloqueo $bloqueo): bool
    {
        return $user->odontologo?->id === $bloqueo->odontologo_id;
    }
}
