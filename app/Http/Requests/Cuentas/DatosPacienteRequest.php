<?php

namespace App\Http\Requests\Cuentas;

use App\Rules\Telefono;
use Illuminate\Foundation\Http\FormRequest;

class DatosPacienteRequest extends FormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:255'],
            'telefono' => ['required', 'string', new Telefono],
            'acepta_mensajes' => ['boolean'],
        ];
    }

    public function telefono(): string
    {
        return (string) Telefono::normalizar($this->input('telefono'));
    }
}
