<?php

namespace App\Services;

use App\Enums\EstadoCita;
use App\Exceptions\ChoqueConCitas;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/**
 * @phpstan-type Tramo array{dia: int, desde: string, hasta: string}
 */
class ChoquesDeAgenda
{
    /**
     * @param  list<int>  $confirmadas
     */
    public function comprobarBloqueo(Odontologo $odontologo, CarbonImmutable $inicio, CarbonImmutable $fin, array $confirmadas): void
    {
        $this->exigir(
            $this->reservadas($odontologo)
                ->where('inicio', '<', $fin->utc())
                ->where('fin', '>', $inicio->utc())
                ->get(),
            $confirmadas,
        );
    }

    /**
     * @param  list<Tramo>  $tramos
     * @param  list<int>  $confirmadas
     */
    public function comprobarHorario(Odontologo $odontologo, array $tramos, array $confirmadas): void
    {
        $this->exigir(
            $this->reservadas($odontologo)->get()->reject(fn (Cita $cita): bool => $this->cabe($cita, $tramos))->values(),
            $confirmadas,
        );
    }

    /**
     * @param  list<Tramo>  $tramos
     */
    private function cabe(Cita $cita, array $tramos): bool
    {
        $dia = Fecha::local($cita->inicio);

        return array_any($tramos, fn (array $tramo): bool => $tramo['dia'] === $dia->dayOfWeekIso
            && $dia->setTimeFromTimeString($tramo['desde']) <= $cita->inicio
            && $dia->setTimeFromTimeString($tramo['hasta']) >= $cita->fin);
    }

    /**
     * @return Builder<Cita>
     */
    private function reservadas(Odontologo $odontologo): Builder
    {
        return Cita::with(['paciente', 'servicio'])
            ->whereBelongsTo($odontologo)
            ->where('estado', EstadoCita::Reservada)
            ->where('fin', '>', now())
            ->orderBy('inicio');
    }

    /**
     * @param  Collection<int, Cita>  $choques
     * @param  list<int>  $confirmadas
     */
    private function exigir(Collection $choques, array $confirmadas): void
    {
        if ($choques->whereNotIn('id', $confirmadas)->isNotEmpty()) {
            throw new ChoqueConCitas($choques);
        }
    }
}
