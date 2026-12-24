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

        $limpio = (string) preg_replace(['/[\s().-]+/', '/^00(?=\d{9})/'], ['', '+'], $valor);

        if (preg_match('/^(?:591)?(\d{8})$/D', $limpio, $partes)) {
            return '+591'.$partes[1];
        }

        return preg_match('/^\+[1-9]\d{7,14}$/D', $limpio) ? $limpio : null;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (self::normalizar($value) === null) {
            $fail('Escribe 8 números. Si es de otro país, empieza con +.');
        }
    }
}
