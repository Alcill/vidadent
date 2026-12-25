<?php

namespace App\Http\Requests\Odontologo;

use App\Models\Odontologo;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class CorreoDeAvisosRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $correo = $this->input('correo_avisos');

        $this->merge(['correo_avisos' => is_string($correo) ? Str::lower(trim($correo)) : null]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'correo_avisos' => ['required', 'string', 'email', 'max:255'],
            'clave_avisos' => $this->input('correo_avisos') === $this->odontologo()->correoDeAvisos()
                ? ['nullable']
                : ['required', 'string', 'current_password'],
        ];
    }

    public function odontologo(): Odontologo
    {
        return $this->user()->odontologo ?? abort(403);
    }
}
