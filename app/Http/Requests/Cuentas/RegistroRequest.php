<?php

namespace App\Http\Requests\Cuentas;

use App\Concerns\PasswordValidationRules;
use App\Enums\Rol;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class RegistroRequest extends DatosPacienteRequest
{
    use PasswordValidationRules;

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower(trim($this->input('email')))]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            'password' => $this->reglasClave(Rol::Paciente),
        ];
    }
}
