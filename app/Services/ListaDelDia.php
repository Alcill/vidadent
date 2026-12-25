<?php

namespace App\Services;

use App\Enums\EstadoCita;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Notifications\ListaDeHoy;
use App\Support\Fecha;
use Illuminate\Database\Eloquent\Builder;

class ListaDelDia
{
    public function __construct(private Agenda $agenda) {}

    public function hayCitas(Odontologo $odontologo): bool
    {
        return $this->citas($odontologo)->exists();
    }

    public function correo(Odontologo $odontologo): ?ListaDeHoy
    {
        $citas = $this->citas($odontologo)->with(['paciente', 'servicio'])->orderBy('inicio')->get();

        return $citas->isEmpty()
            ? null
            : new ListaDeHoy($citas, $this->agenda->porResolver($odontologo)['total']);
    }

    /**
     * @return Builder<Cita>
     */
    private function citas(Odontologo $odontologo): Builder
    {
        $hoy = Fecha::hoy();

        return Cita::whereBelongsTo($odontologo)
            ->where('estado', '<>', EstadoCita::Cancelada)
            ->where('inicio', '>=', $hoy->utc())
            ->where('inicio', '<', $hoy->addDay()->utc());
    }
}
