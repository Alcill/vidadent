<?php

namespace App\Http\Requests\Reserva;

use App\Rules\Telefono;
use App\Support\DatosDeInvitado;
use Illuminate\Support\Str;

class DatosRequest extends EleccionRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge(['nombre' => is_string($this->input('nombre')) ? Str::squish($this->input('nombre')) : null]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        if ($this->user() !== null) {
            return [];
        }

        return [
            'nombre' => ['required', 'string', 'max:255'],
            'celular' => ['required', 'string', 'max:40', new Telefono],
            'asunto' => ['prohibited'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nombre.required' => 'Escribe tu nombre.',
            'celular.required' => 'Escribe tu celular.',
            'asunto.prohibited' => 'No pudimos agendar. Vuelve a intentarlo.',
        ];
    }

    public function datos(): DatosDeInvitado
    {
        return new DatosDeInvitado(
            $this->string('nombre')->value(),
            (string) Telefono::normalizar($this->input('celular')),
        );
    }
}
