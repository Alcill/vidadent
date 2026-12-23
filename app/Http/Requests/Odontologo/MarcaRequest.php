<?php

namespace App\Http\Requests\Odontologo;

use App\Enums\EstadoCita;
use Illuminate\Validation\Rule;

class MarcaRequest extends AgendaRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return ['estado' => ['required', Rule::enum(EstadoCita::class)->only([EstadoCita::Atendida, EstadoCita::NoAsistio])]];
    }
}
