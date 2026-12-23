<?php

namespace App\Actions;

use App\Enums\TipoEvento;
use App\Exceptions\CambioDeCorreoRechazado;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ConfirmarCorreo
{
    public function __construct(private RegistroDeSeguridad $registro, private UnirCitasPorCorreo $unirCitas) {}

    public function handle(User $user, string $codigo): void
    {
        try {
            $confirmado = DB::transaction(fn (): bool => $this->confirmar($user, $codigo));
        } catch (UniqueConstraintViolationException) {
            $confirmado = false;
        }

        Cache::forget(PedirCambioDeCorreo::clave($user));

        if (! $confirmado) {
            $user->refresh()->forceFill(['correo_pendiente' => null])->save();

            throw new CambioDeCorreoRechazado('Ese correo ya lo usa otra cuenta. Tu correo sigue siendo el de antes.');
        }

        $this->registro->anotar(TipoEvento::CambioCorreoConfirmado, $user, request()->ip());
    }

    private function confirmar(User $user, string $codigo): bool
    {
        $cuenta = User::whereKey($user->id)->lockForUpdate()->firstOrFail();
        $pendiente = (string) $cuenta->correo_pendiente;
        $huella = (string) Cache::get(PedirCambioDeCorreo::clave($cuenta));

        if ($pendiente === '' || ! hash_equals($huella, PedirCambioDeCorreo::huella($codigo, $pendiente))) {
            throw new CambioDeCorreoRechazado('Ese enlace ya no sirve. Pide el cambio otra vez desde Mi cuenta.');
        }

        if (User::where('email', $pendiente)->exists()) {
            return false;
        }

        $cuenta->forceFill([
            'email' => $pendiente,
            'email_verified_at' => now(),
            'correo_pendiente' => null,
        ])->save();
        $this->unirCitas->handle($cuenta);

        return true;
    }
}
