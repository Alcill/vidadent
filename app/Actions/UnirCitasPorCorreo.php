<?php

namespace App\Actions;

use App\Models\Paciente;
use App\Models\User;
use App\Support\CandadoDePersona;
use Illuminate\Support\Facades\DB;

class UnirCitasPorCorreo
{
    public function handle(User $user): void
    {
        if (! $user->esPaciente() || ! $user->hasVerifiedEmail() || $user->estaSuspendida()) {
            return;
        }

        DB::transaction(function () use ($user): void {
            CandadoDePersona::porCorreo($user->email);

            Paciente::whereNull('user_id')
                ->where('correo', $user->email)
                ->update(['user_id' => $user->id, 'correo' => null]);
        });
    }
}
