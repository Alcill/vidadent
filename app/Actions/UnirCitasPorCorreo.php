<?php

namespace App\Actions;

use App\Models\Paciente;
use App\Models\User;

class UnirCitasPorCorreo
{
    public function handle(User $user): void
    {
        if (! $user->esPaciente() || ! $user->hasVerifiedEmail() || $user->estaSuspendida()) {
            return;
        }

        Paciente::whereNull('user_id')
            ->where('correo', $user->email)
            ->update(['user_id' => $user->id, 'correo' => null]);
    }
}
