<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class ActualizarCuenta
{
    public function __construct(private PedirCambioDeCorreo $pedirCambio) {}

    public function handle(User $user, string $nombre, string $email, ?string $telefono, bool $aceptaMensajes): bool
    {
        DB::transaction(function () use ($user, $nombre, $telefono, $aceptaMensajes): void {
            $user->update(['name' => $nombre]);
            $user->odontologo?->update(['nombre' => $nombre]);

            if ($user->titular !== null && $telefono !== null) {
                $user->titular
                    ->fill(['nombre' => $nombre, 'telefono' => $telefono])
                    ->aceptarMensajes($aceptaMensajes)
                    ->save();
            }
        });

        if ($email === $user->email) {
            return false;
        }

        $this->pedirCambio->handle($user, $email);

        return true;
    }
}
