<?php

namespace App\Http\Requests\Cuentas;

use App\Models\User;
use App\Rules\Telefono;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class MiCuentaRequest extends FormRequest
{
    public function authorize(): bool
    {
        $titular = $this->cuenta()->titular;

        return $titular === null || $this->cuenta()->can('update', $titular);
    }

    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        $this->merge(['email' => $this->cuenta()->tieneClave() && is_string($email)
            ? Str::lower(trim($email))
            : $this->cuenta()->email]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $cambiaCorreo = $this->input('email') !== $this->cuenta()->email;

        return [
            'nombre' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)->ignore($this->cuenta()->id)],
            'clave_actual' => $cambiaCorreo ? ['required', 'string', 'current_password'] : ['nullable'],
            'telefono' => $this->cuenta()->esPaciente() ? ['required', 'string', new Telefono] : ['exclude'],
            'acepta_mensajes' => ['boolean'],
        ];
    }

    public function cuenta(): User
    {
        /** @var User */
        return $this->user();
    }
}
