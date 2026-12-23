<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class Telefono implements ValidationRule
{
    public static function normalizar(mixed $valor): ?string
    {
        if (! is_string($valor)) {
            return null;
        }

        $limpio = (string) preg_replace('/[\s().-]+/', '', $valor);

        if (preg_match('/^\d{8}$/D', $limpio)) {
            return '+591'.$limpio;
        }

        return preg_match('/^\+[1-9]\d{7,14}$/D', $limpio) ? $limpio : null;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (self::normalizar($value) === null) {
            $fail('Escribe 8 dígitos, o el número con + y el código de tu país.');
        }
    }
}
