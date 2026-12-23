<?php

namespace App\Http\Requests\Reserva;

use App\Rules\Telefono;
use App\Support\DatosDeInvitado;
use Illuminate\Support\Str;

class DatosRequest extends EleccionRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'nombre' => is_string($this->input('nombre')) ? Str::squish($this->input('nombre')) : null,
            'correo' => is_string($this->input('correo')) ? Str::lower(trim($this->input('correo'))) : null,
        ]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:255'],
            'telefono' => ['required', 'string', new Telefono],
            'correo' => ['required', 'string', 'email', 'max:255'],
        ];
    }

    public function datos(): DatosDeInvitado
    {
        return new DatosDeInvitado(
            $this->string('nombre')->value(),
            (string) Telefono::normalizar($this->input('telefono')),
            $this->string('correo')->value(),
        );
    }
}
