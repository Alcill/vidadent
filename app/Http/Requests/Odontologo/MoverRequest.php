<?php

namespace App\Http\Requests\Odontologo;

use App\Http\Requests\Reserva\EleccionRequest;
use App\Models\Cita;
use App\Support\Eleccion;

class MoverRequest extends EleccionRequest
{
    private ?Cita $cita = null;

    public function cita(): Cita
    {
        return $this->cita ??= Cita::whereBelongsTo($this->user()->odontologo ?? abort(403))
            ->with(['paciente', 'servicio'])
            ->findOrFail((int) $this->route('cita'));
    }

    public function eleccion(): Eleccion
    {
        return $this->con($this->cita()->servicio, true);
    }
}
