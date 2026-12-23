<?php

namespace App\Listeners;

use App\Enums\TipoEvento;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Contracts\Auth\Authenticatable;
use Laravel\Fortify\Events\TwoFactorAuthenticationConfirmed;
use Laravel\Fortify\Events\TwoFactorAuthenticationDisabled;
use Laravel\Fortify\Events\TwoFactorAuthenticationFailed;

class AnotarEventosDeSeguridad
{
    public function __construct(private RegistroDeSeguridad $registro) {}

    public function handleLogin(Login $event): void
    {
        $this->anotar(TipoEvento::IngresoCorrecto, $event->user);
    }

    public function handleFailed(Failed $event): void
    {
        $email = $event->credentials['email'] ?? null;

        $this->anotar(TipoEvento::IngresoFallido, $event->user
            ?? (is_string($email) ? User::where('email', mb_strtolower($email))->first() : null));
    }

    public function handleTwoFactorFailed(TwoFactorAuthenticationFailed $event): void
    {
        $this->anotar(TipoEvento::IngresoFallido, $event->user);
    }

    public function handlePasswordReset(PasswordReset $event): void
    {
        $this->anotar(TipoEvento::ContrasenaRestablecida, $event->user);
    }

    public function handleTwoFactorConfirmed(TwoFactorAuthenticationConfirmed $event): void
    {
        $this->anotar(TipoEvento::DobleFactorActivado, $event->user);
    }

    public function handleTwoFactorDisabled(TwoFactorAuthenticationDisabled $event): void
    {
        $this->anotar(TipoEvento::DobleFactorDesactivado, $event->user);
    }

    private function anotar(TipoEvento $tipo, ?Authenticatable $user): void
    {
        $this->registro->anotar($tipo, $user instanceof User ? $user : null, request()->ip());
    }
}
