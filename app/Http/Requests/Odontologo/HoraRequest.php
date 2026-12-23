<?php

namespace App\Http\Requests\Odontologo;

use App\Support\Fecha;
use Carbon\CarbonImmutable;

class HoraRequest extends AgendaRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'dia' => ['required', 'date_format:Y-m-d'],
            'hora' => ['required', 'string', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/D'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['dia.*' => 'Elige un día.', 'hora.*' => 'Elige una hora.'];
    }

    public function inicio(): CarbonImmutable
    {
        return Fecha::dia($this->string('dia')->value())->setTimeFromTimeString($this->string('hora')->value());
    }
}
