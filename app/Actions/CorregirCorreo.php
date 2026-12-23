<?php

namespace App\Actions;

use App\Exceptions\CambioDeCorreoRechazado;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class CorregirCorreo
{
    public function handle(User $user, string $correo): void
    {
        try {
            $cuenta = DB::transaction(function () use ($user, $correo): User {
                $cuenta = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

                if ($cuenta->hasVerifiedEmail()) {
                    throw new CambioDeCorreoRechazado('Tu correo ya está verificado. Cámbialo desde Mi cuenta.');
                }

                $cuenta->update(['email' => $correo]);

                return $cuenta;
            });
        } catch (UniqueConstraintViolationException) {
            throw new CambioDeCorreoRechazado('Ese correo ya tiene una cuenta.');
        }

        $cuenta->sendEmailVerificationNotification();
    }
}
