<?php

namespace App\Concerns;

use App\Enums\Rol;
use Illuminate\Validation\Rules\Password;

trait PasswordValidationRules
{
    /**
     * @return array<int, Password|string>
     */
    protected function reglasClave(Rol $rol): array
    {
        return ['required', 'string', Password::min($rol->minimoClave())->max(72), 'confirmed'];
    }
}
