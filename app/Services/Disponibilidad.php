<?php

namespace App\Services;

use App\Enums\EstadoCita;
use App\Enums\EstadoDia;
use App\Enums\ModoReserva;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Horario;
use App\Models\Odontologo;
use App\Models\Servicio;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * @phpstan-type Intervalo array{int, int}
 */
class Disponibilidad
{
    /**
     * @param  string  $desde  Fecha local, Y-m-d
     * @param  string  $hasta  Fecha local, Y-m-d
     * @return list<DiaDisponible>
     */
    public function calcular(Odontologo $odontologo, Servicio $servicio, string $desde, string $hasta, ModoReserva $modo): array
    {
        return $this->dias($odontologo, $servicio->activo ? $servicio->duracion_minutos : null, $desde, $hasta, $modo);
    }

    /**
     * Con su duración, sin contarse ocupada.
     *
     * @return list<DiaDisponible>
     */
    public function paraMover(Cita $cita, string $desde, string $hasta): array
    {
        return $this->dias($cita->odontologo, $cita->minutos(), $desde, $hasta, ModoReserva::Odontologo, $cita->id);
    }

    /**
     * @return list<DiaDisponible>
     */
    private function dias(Odontologo $odontologo, ?int $minutos, string $desde, string $hasta, ModoReserva $modo, ?int $sinContar = null): array
    {
        $primero = Fecha::dia($desde);
        $ultimo = Fecha::dia($hasta);
        $horarios = $odontologo->horarios()->orderBy('desde')->get()->groupBy('dia');
        $bloqueos = $this->intervalos(Bloqueo::whereBelongsTo($odontologo), $primero, $ultimo->addDay());
        $citas = $this->intervalos(
            Cita::whereBelongsTo($odontologo)->where('estado', '<>', EstadoCita::Cancelada)->whereKeyNot($sinContar ?? 0),
            $primero,
            $ultimo->addDay(),
        );

        $dias = [];

        for ($dia = $primero; $dia <= $ultimo; $dia = $dia->addDay()) {
            $dias[] = $this->enRango($dia, $modo)
                ? $this->resolver($dia, $horarios->get($dia->dayOfWeekIso, collect()), $bloqueos, $citas, $minutos)
                : new DiaDisponible($dia->toDateString(), EstadoDia::FueraDeRango);
        }

        return $dias;
    }

    private function enRango(CarbonImmutable $dia, ModoReserva $modo): bool
    {
        $hoy = Fecha::hoy();

        return match ($modo) {
            ModoReserva::Odontologo => $dia >= $hoy,
            ModoReserva::Paciente => $dia >= $hoy->addDays(config()->integer('vidadent.dias_minimo'))
                && $dia <= $hoy->addDays(config()->integer('vidadent.dias_maximo')),
        };
    }

    /**
     * @param  Collection<int, Horario>  $horarios
     * @param  list<Intervalo>  $bloqueos
     * @param  list<Intervalo>  $citas
     */
    private function resolver(CarbonImmutable $dia, Collection $horarios, array $bloqueos, array $citas, ?int $minutos): DiaDisponible
    {
        $delDia = [$dia->getTimestamp(), $dia->addDay()->getTimestamp()];
        $bloqueos = $this->queTocan($bloqueos, $delDia);
        $citas = $this->queTocan($citas, $delDia);
        $atencion = $libre = 0;
        $inicios = [];

        foreach ($horarios as $horario) {
            $tramo = [
                $dia->setTimeFromTimeString($horario->desde)->getTimestamp(),
                $dia->setTimeFromTimeString($horario->hasta)->getTimestamp(),
            ];
            $abiertos = $this->restar([$tramo], $bloqueos);
            $libres = $this->restar($abiertos, $citas);
            $atencion += $this->sumar($abiertos);
            $libre += $this->sumar($libres);

            if ($minutos !== null) {
                array_push($inicios, ...$this->inicios($tramo, $libres, $minutos));
            }
        }

        if ($atencion === 0) {
            return new DiaDisponible($dia->toDateString(), EstadoDia::Cerrado);
        }

        return new DiaDisponible(
            $dia->toDateString(),
            $inicios === [] ? EstadoDia::Completo : EstadoDia::Libre,
            $inicios,
            intdiv(($atencion - $libre) * 100, $atencion),
        );
    }

    /**
     * @param  Intervalo  $tramo
     * @param  list<Intervalo>  $libres
     * @return list<CarbonImmutable>
     */
    private function inicios(array $tramo, array $libres, int $minutos): array
    {
        $ahora = now()->getTimestamp();
        $paso = config()->integer('vidadent.minutos_entre_inicios') * 60;
        $inicios = [];

        for ($inicio = $tramo[0]; $inicio + $minutos * 60 <= $tramo[1]; $inicio += $paso) {
            $fin = $inicio + $minutos * 60;

            if ($inicio >= $ahora && array_any($libres, fn (array $hueco): bool => $hueco[0] <= $inicio && $fin <= $hueco[1])) {
                $inicios[] = CarbonImmutable::createFromTimestampUTC($inicio);
            }
        }

        return $inicios;
    }

    /**
     * @param  Builder<Bloqueo>|Builder<Cita>  $consulta
     * @return list<Intervalo>
     */
    private function intervalos(Builder $consulta, CarbonImmutable $desde, CarbonImmutable $hasta): array
    {
        $intervalos = [];

        foreach ($consulta->where('inicio', '<', $hasta->utc())->where('fin', '>', $desde->utc())->get(['inicio', 'fin']) as $fila) {
            $intervalos[] = [$fila->inicio->getTimestamp(), $fila->fin->getTimestamp()];
        }

        return $intervalos;
    }

    /**
     * @param  list<Intervalo>  $intervalos
     * @param  Intervalo  $limite
     * @return list<Intervalo>
     */
    private function queTocan(array $intervalos, array $limite): array
    {
        return array_values(array_filter($intervalos, fn (array $i): bool => $i[0] < $limite[1] && $i[1] > $limite[0]));
    }

    /**
     * @param  list<Intervalo>  $tramos
     * @param  list<Intervalo>  $ocupados
     * @return list<Intervalo>
     */
    private function restar(array $tramos, array $ocupados): array
    {
        foreach ($ocupados as [$inicio, $fin]) {
            $quedan = [];

            foreach ($tramos as [$desde, $hasta]) {
                if ($desde < min($inicio, $hasta)) {
                    $quedan[] = [$desde, min($inicio, $hasta)];
                }

                if (max($fin, $desde) < $hasta) {
                    $quedan[] = [max($fin, $desde), $hasta];
                }
            }

            $tramos = $quedan;
        }

        return $tramos;
    }

    /**
     * @param  list<Intervalo>  $intervalos
     */
    private function sumar(array $intervalos): int
    {
        return array_sum(array_map(fn (array $i): int => $i[1] - $i[0], $intervalos));
    }
}
