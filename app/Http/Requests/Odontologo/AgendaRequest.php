<?php

namespace App\Http\Requests\Odontologo;

use App\Models\Cita;
use App\Models\Odontologo;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;

class AgendaRequest extends FormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [];
    }

    public function odontologo(): Odontologo
    {
        return $this->user()->odontologo ?? abort(403);
    }

    public function dia(): CarbonImmutable
    {
        $dia = Fecha::valida($this->query('dia'));

        return $dia === null ? Fecha::hoy() : Fecha::dia($dia);
    }

    public function cita(): ?Cita
    {
        if ($this->query('cita') === null) {
            return null;
        }

        $id = filter_var($this->query('cita'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => PHP_INT_MAX]]);

        return $id === false ? abort(404) : Cita::whereBelongsTo($this->odontologo())
            ->with(['paciente', 'servicio', 'creador', 'historial' => fn ($h) => $h->with('user')->orderBy('id')])
            ->findOrFail($id);
    }
}
