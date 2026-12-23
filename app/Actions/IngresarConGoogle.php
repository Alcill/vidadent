<?php

namespace App\Actions;

use App\Enums\Rol;
use App\Enums\TipoEvento;
use App\Exceptions\IngresoRechazado;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class IngresarConGoogle
{
    public function __construct(private RegistroDeSeguridad $registro, private UnirCitasPorCorreo $unirCitas) {}

    public function handle(string $googleId, string $email, bool $correoVerificado, ?string $nombre): User
    {
        if ($googleId === '' || $email === '' || ! $correoVerificado) {
            throw new IngresoRechazado('Google todavía no verificó ese correo. Verifícalo en tu cuenta de Google o regístrate con tu correo.');
        }

        return DB::transaction(function () use ($googleId, $email, $nombre): User {
            $user = User::where('google_id', $googleId)->lockForUpdate()->first()
                ?? User::where('email', Str::lower($email))->lockForUpdate()->first();

            if ($user === null) {
                return $this->crear($googleId, $email, $nombre);
            }

            $this->comprobar($user, $googleId);

            if ($user->google_id === null) {
                $this->unir($user, $googleId);
            }

            return $user;
        });
    }

    private function comprobar(User $user, string $googleId): void
    {
        if (! $user->esPaciente()) {
            throw new IngresoRechazado('Esa cuenta no entra con Google. Ingresa con tu correo y contraseña.', $user);
        }

        if ($user->estaSuspendida()) {
            throw new IngresoRechazado('Tu cuenta está suspendida. Comunícate con el consultorio.', $user);
        }

        if ($user->google_id !== null && $user->google_id !== $googleId) {
            throw new IngresoRechazado('Ese correo ya está unido a otra cuenta de Google. Ingresa con tu contraseña.', $user);
        }
    }

    private function crear(string $googleId, string $email, ?string $nombre): User
    {
        $user = new User([
            'name' => Str::limit(trim((string) $nombre) ?: Str::before($email, '@'), 255, ''),
            'email' => $email,
        ]);
        $user->rol = Rol::Paciente;
        $user->google_id = $googleId;
        $user->email_verified_at = now();
        $user->save();
        $this->unirCitas->handle($user);

        return $user;
    }

    private function unir(User $user, string $googleId): void
    {
        $this->registro->anotar(TipoEvento::GoogleUnido, $user, request()->ip());

        if ($user->hasVerifiedEmail()) {
            $user->forceFill(['google_id' => $googleId])->save();

            return;
        }

        if ($user->hasEnabledTwoFactorAuthentication()) {
            $this->registro->anotar(TipoEvento::DobleFactorDesactivado, $user, request()->ip());
        }

        $user->cerrarSesiones();
        $user->forceFill([
            'google_id' => $googleId,
            'email_verified_at' => now(),
            'password' => null,
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();
        $this->unirCitas->handle($user);
    }
}
