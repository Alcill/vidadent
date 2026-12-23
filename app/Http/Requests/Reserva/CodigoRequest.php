<?php

namespace App\Http\Requests\Reserva;

class CodigoRequest extends EleccionRequest
{
    protected function prepareForValidation(): void
    {
        $codigo = $this->input('codigo');

        $this->merge(['codigo' => is_string($codigo) ? preg_replace('/\s+/', '', $codigo) : null]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return ['codigo' => ['required', 'string', 'regex:/^\d{6}$/D']];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'codigo.required' => 'Escribe el código que te llegó.',
            'codigo.regex' => 'El código tiene 6 números.',
        ];
    }

    public function codigo(): string
    {
        return $this->string('codigo')->value();
    }
}
