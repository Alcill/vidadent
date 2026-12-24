<?php

namespace App\Services;

use App\Enums\EstadoCita;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Horario;
use App\Models\Odontologo;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class Agenda
{
    private const PROXIMAS = 3;

    private const EN_LISTA = 30;

    /**
     * @return array{fecha: string, minuto: int}
     */
    public function ahora(): array
    {
        return ['fecha' => Fecha::hoy()->toDateString(), 'minuto' => Fecha::minuto(now())];
    }

    /**
     * La que está ahora y las que siguen.
     *
     * @return list<array<string, mixed>>
     */
    public function proximas(Odontologo $odontologo): array
    {
        return $this->resumir($this->reservadas($odontologo)->where('fin', '>', now())->orderBy('inicio')->limit(self::PROXIMAS));
    }

    /**
     * La que sigue ese día, o la última.
     */
    public function elegida(Odontologo $odontologo, CarbonImmutable $dia): ?Cita
    {
        $citas = Cita::whereBelongsTo($odontologo)->conDetalle()
            ->where('estado', '!=', EstadoCita::Cancelada)
            ->whereBetween('inicio', [$dia->utc(), $dia->endOfDay()->utc()])
            ->orderBy('inicio')
            ->get();

        return $citas->first(fn (Cita $cita): bool => $cita->estado === EstadoCita::Reservada && $cita->fin > now()) ?? $citas->last();
    }

    /**
     * @return array{total: int, citas: list<array<string, mixed>>}
     */
    public function porResolver(Odontologo $odontologo): array
    {
        $zona = config()->string('vidadent.zona_horaria');

        return $this->contar($this->reservadas($odontologo)
            ->where('inicio', '>', now())
            ->where(fn (Builder $c) => $c
                ->whereExists(Bloqueo::query()
                    ->whereColumn('bloqueos.odontologo_id', 'citas.odontologo_id')
                    ->whereColumn('bloqueos.inicio', '<', 'citas.fin')
                    ->whereColumn('bloqueos.fin', '>', 'citas.inicio'))
                ->orWhereNotExists(Horario::query()
                    ->whereColumn('horarios.odontologo_id', 'citas.odontologo_id')
                    ->whereRaw('horarios.dia = extract(isodow from citas.inicio at time zone ?)', [$zona])
                    ->whereRaw('horarios.desde <= (citas.inicio at time zone ?)::time', [$zona])
                    ->whereRaw('horarios.hasta >= (citas.fin at time zone ?)::time', [$zona])))
            ->orderBy('inicio'));
    }

    /**
     * @return array{total: int, citas: list<array<string, mixed>>}
     */
    public function sinMarcar(Odontologo $odontologo): array
    {
        return $this->contar($this->reservadas($odontologo)->where('fin', '<=', now())->orderByDesc('inicio'));
    }

    /**
     * @return array<string, mixed>
     */
    public function dia(Odontologo $odontologo, CarbonImmutable $dia): array
    {
        return $this->dias($odontologo, $dia, $dia)[0];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function semana(Odontologo $odontologo, CarbonImmutable $dia): array
    {
        $lunes = $dia->startOfWeek(CarbonImmutable::MONDAY);

        return $this->dias($odontologo, $lunes, $lunes->addDays(6));
    }

    /**
     * Días de la semana sin horario y fechas bloqueadas enteras.
     *
     * @return array{semana: list<int>, rangos: list<array{desde: string, hasta: string}>}
     */
    public function cerrados(Odontologo $odontologo): array
    {
        $horarios = $this->horarios($odontologo);
        $rangos = [];

        foreach ($this->bloqueosUnidos($odontologo) as [$inicio, $fin]) {
            $cierra = fn (CarbonImmutable $dia): bool => $horarios->has($dia->dayOfWeekIso)
                && $horarios->get($dia->dayOfWeekIso)->every(fn (Horario $h): bool => $inicio <= $dia->setTimeFromTimeString($h->desde)
                    && $fin >= $dia->setTimeFromTimeString($h->hasta));
            $primero = $inicio->startOfDay();
            $ultimo = $fin->subSecond()->startOfDay();
            $desde = $cierra($primero) ? $primero : $primero->addDay();
            $hasta = $cierra($ultimo) ? $ultimo : $ultimo->subDay();

            if ($desde <= $hasta) {
                $rangos[] = ['desde' => $desde->toDateString(), 'hasta' => $hasta->toDateString()];
            }
        }

        return [
            'semana' => array_values(array_filter(range(1, 7), fn (int $dia): bool => ! $horarios->has($dia))),
            'rangos' => $rangos,
        ];
    }

    /**
     * Se lee una vez por página.
     *
     * @return Collection<int, Collection<int, Horario>>
     */
    private function horarios(Odontologo $odontologo): Collection
    {
        return $odontologo->horarios->toBase()->sortBy('desde')->groupBy('dia');
    }

    /**
     * Los que se tocan cuentan como uno.
     *
     * @return list<array{CarbonImmutable, CarbonImmutable}>
     */
    private function bloqueosUnidos(Odontologo $odontologo): array
    {
        $unidos = [];

        foreach ($odontologo->bloqueos()->orderBy('inicio')->get() as $bloqueo) {
            $inicio = Fecha::local($bloqueo->inicio);
            $fin = Fecha::local($bloqueo->fin);
            $anterior = array_key_last($unidos);

            if ($anterior !== null && $inicio <= $unidos[$anterior][1]) {
                $unidos[$anterior][1] = $unidos[$anterior][1]->max($fin);
            } else {
                $unidos[] = [$inicio, $fin];
            }
        }

        return $unidos;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function dias(Odontologo $odontologo, CarbonImmutable $primero, CarbonImmutable $ultimo): array
    {
        $entre = fn (Builder $c): Builder => $c->where('inicio', '<', $ultimo->addDay()->utc())->where('fin', '>', $primero->utc())->orderBy('inicio');
        $horarios = $this->horarios($odontologo);
        $bloqueos = Bloqueo::whereBelongsTo($odontologo)->tap($entre)->get();
        $citas = Cita::with(['paciente', 'servicio'])->whereBelongsTo($odontologo)->tap($entre)->get()
            ->groupBy(fn (Cita $cita): string => Fecha::local($cita->inicio)->toDateString());
        $dias = [];

        for ($dia = $primero; $dia <= $ultimo; $dia = $dia->addDay()) {
            $dias[] = $this->armar(
                $dia,
                $horarios->get($dia->dayOfWeekIso, collect()),
                $bloqueos->filter(fn (Bloqueo $b): bool => $b->inicio < $dia->addDay() && $b->fin > $dia),
                $citas->get($dia->toDateString(), collect()),
            );
        }

        return $dias;
    }

    /**
     * @param  Collection<int, Horario>  $horarios
     * @param  Collection<int, Bloqueo>  $bloqueos
     * @param  Collection<int, Cita>  $citas
     * @return array<string, mixed>
     */
    private function armar(CarbonImmutable $dia, Collection $horarios, Collection $bloqueos, Collection $citas): array
    {
        $tramos = $horarios->map(fn (Horario $h): array => [
            'inicio' => Fecha::minuto($dia->setTimeFromTimeString($h->desde)),
            'fin' => Fecha::minuto($dia->setTimeFromTimeString($h->hasta)),
        ])->values()->all();
        $cerrados = $bloqueos->map(fn (Bloqueo $b): array => [
            'id' => $b->id,
            'inicio' => $b->inicio <= $dia ? 0 : Fecha::minuto($b->inicio),
            'fin' => $b->fin >= $dia->addDay() ? 24 * 60 : Fecha::minuto($b->fin),
            'motivo' => $b->motivo,
        ])->values()->all();
        [$canceladas, $firmes] = $citas
            ->map(fn (Cita $cita): array => $this->cita($cita, $tramos, $cerrados))
            ->partition(fn (array $cita): bool => $cita['estado'] === EstadoCita::Cancelada->value);

        return [
            'fecha' => $dia->toDateString(),
            'tramos' => $tramos,
            'bloqueos' => $cerrados,
            'citas' => $firmes->values()->all(),
            'canceladas' => $canceladas->values()->all(),
        ];
    }

    /**
     * @param  array<int, array{inicio: int, fin: int}>  $tramos
     * @param  array<int, array{id: int, inicio: int, fin: int, motivo: string|null}>  $bloqueos
     * @return array<string, mixed>
     */
    private function cita(Cita $cita, array $tramos, array $bloqueos): array
    {
        $inicio = Fecha::minuto($cita->inicio);
        $fin = $inicio + $cita->minutos();
        $choca = array_any($bloqueos, fn (array $b): bool => $b['inicio'] < $fin && $b['fin'] > $inicio)
            || ! array_any($tramos, fn (array $t): bool => $t['inicio'] <= $inicio && $t['fin'] >= $fin);

        return [
            ...$this->basica($cita),
            'inicio' => $inicio,
            'fin' => $fin,
            'porResolver' => $choca && $cita->porEmpezar(),
        ];
    }

    /**
     * @return Builder<Cita>
     */
    private function reservadas(Odontologo $odontologo): Builder
    {
        return Cita::whereBelongsTo($odontologo)->where('estado', EstadoCita::Reservada);
    }

    /**
     * @param  Builder<Cita>  $consulta
     * @return array{total: int, citas: list<array<string, mixed>>}
     */
    private function contar(Builder $consulta): array
    {
        return ['total' => (clone $consulta)->reorder()->count(), 'citas' => $this->resumir($consulta->limit(self::EN_LISTA))];
    }

    /**
     * @param  Builder<Cita>  $consulta
     * @return list<array<string, mixed>>
     */
    private function resumir(Builder $consulta): array
    {
        return array_values($consulta->with(['paciente', 'servicio'])->get()->map(fn (Cita $cita): array => [
            ...$this->basica($cita),
            'dia' => Fecha::local($cita->inicio)->toDateString(),
            'inicio' => Fecha::minuto($cita->inicio),
            'fin' => Fecha::minuto($cita->inicio) + $cita->minutos(),
        ])->all());
    }

    /**
     * @return array{id: int, paciente: string, servicio: string, estado: string}
     */
    private function basica(Cita $cita): array
    {
        return [
            'id' => $cita->id,
            'paciente' => $cita->paciente->nombre,
            'servicio' => $cita->servicio->nombre,
            'estado' => $cita->estado->value,
        ];
    }
}
