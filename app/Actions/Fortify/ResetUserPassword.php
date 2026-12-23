<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Enums\TipoEvento;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\ResetsUserPasswords;

class ResetUserPassword implements ResetsUserPasswords
{
    use PasswordValidationRules;

    public function __construct(private RegistroDeSeguridad $registro) {}

    /**
     * @param  array<string, string>  $input
     */
    public function reset(User $user, array $input): void
    {
        Validator::make($input, ['password' => $this->reglasClave($user->rol)])->validate();

        $user->forceFill(['password' => $input['password']]);

        if (! $user->hasVerifiedEmail()) {
            if ($user->hasEnabledTwoFactorAuthentication()) {
                $this->registro->anotar(TipoEvento::DobleFactorDesactivado, $user, request()->ip());
            }

            $user->forceFill([
                'email_verified_at' => now(),
                'google_id' => null,
                'two_factor_secret' => null,
                'two_factor_recovery_codes' => null,
                'two_factor_confirmed_at' => null,
            ]);
        }

        $user->cerrarSesiones();
    }
}
