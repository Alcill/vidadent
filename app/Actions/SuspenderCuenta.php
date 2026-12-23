<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class SuspenderCuenta
{
    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $user->forceFill(['suspendida_en' => now()])->save();
            $user->cerrarSesiones();
        });
    }
}
