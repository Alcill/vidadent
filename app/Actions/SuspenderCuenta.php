<?php

namespace App\Actions;

use App\Enums\TipoEvento;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Support\Facades\DB;

class SuspenderCuenta
{
    public function __construct(private RegistroDeSeguridad $registro) {}

    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $user->forceFill(['suspendida_en' => now()])->save();
            $user->cerrarSesiones();
            $this->registro->anotar(TipoEvento::CuentaSuspendida, $user, request()->ip());
        });
    }
}
