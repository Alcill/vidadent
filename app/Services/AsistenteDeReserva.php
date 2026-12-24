<?php

namespace App\Services;

use App\Enums\EstadoDia;
use App\Enums\ModoReserva;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Servicio;
use App\Models\User;
use App\Support\Eleccion;
use App\Support\Fecha;
use App\Support\ReservaEnCurso;
use Carbon\CarbonImmutable;
use Closure;

/**
 * @phpstan-type Calculo Closure(string, string): list<DiaDisponible>
 */
class AsistenteDeReserva
{
    private const DIAS_POR_PAGINA = 35;

    private const DESDE = '09:00';

    public function __construct(
        private Consultorio $consultorio,
        private Disponibilidad $disponibilidad,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function paraPaciente(Eleccion $eleccion, ?User $user, ReservaEnCurso $enCurso): array
    {
        $odontologo = $this->consultorio->odontologo();
        $servicio = $eleccion->servicio;
        $base = ['contacto' => $this->consultorio->contacto()];

        if ($odontologo === null || $servicio === null) {
            return [...$base, 'paso' => 'cerrado'];
        }

        if ($user !== null && $this->alcanzoElTope($user)) {
            return [...$base, 'paso' => 'tope'];
        }

        return [
            ...$base,
            'servicios' => $this->servicios(),
            'persona' => $user?->titular?->nombre,
            'datos' => $user === null ? $enCurso->datos() : null,
            ...$this->recorrer(
                $eleccion,
                fn (string $desde, string $hasta): array => $this->disponibilidad->calcular($odontologo, $servicio, $desde, $hasta, ModoReserva::Paciente),
                conLimite: true,
            ),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function paraAnotar(Eleccion $eleccion, Odontologo $odontologo): array
    {
        $servicio = $eleccion->servicio;

        if ($servicio === null) {
            return ['paso' => 'cerrado'];
        }

        return ['servicios' => $this->servicios(), ...$this->recorrer(
            $eleccion,
            fn (string $desde, string $hasta): array => $this->disponibilidad->calcular($odontologo, $servicio, $desde, $hasta, ModoReserva::Odontologo),
        )];
    }

    /**
     * @return array<string, mixed>
     */
    public function paraMover(Eleccion $eleccion, Cita $cita): array
    {
        return $this->recorrer(
            $eleccion,
            fn (string $desde, string $hasta): array => array_map(
                fn (DiaDisponible $dia): DiaDisponible => $dia->sin($cita->inicio),
                $this->disponibilidad->paraMover($cita, $desde, $hasta),
            ),
        );
    }

    /**
     * @return list<array{id: int, nombre: string}>
     */
    public function servicios(): array
    {
        return array_values(Servicio::activos()->get()
            ->sortByDesc(fn (Servicio $servicio): bool => $servicio->esConsulta())
            ->map(fn (Servicio $servicio): array => $servicio->only(['id', 'nombre']))
            ->all());
    }

    /**
     * @param  Calculo  $calcular
     * @return array<string, mixed>
     */
    private function recorrer(Eleccion $eleccion, Closure $calcular, bool $conLimite = false): array
    {
        $elegido = ['servicio' => $eleccion->servicio?->id, 'dia' => null, 'hora' => null];

        if ($eleccion->dia === null) {
            return ['paso' => 'dia', 'eleccion' => $elegido, ...$this->calendario($eleccion, $calcular, $conLimite)];
        }

        [$dia] = $calcular($eleccion->dia, $eleccion->dia);

        if ($dia->inicios === []) {
            return [
                'paso' => 'dia',
                'eleccion' => $elegido,
                'avisoPaso' => 'Ese día ya no tiene lugar.',
                ...$this->calendario($eleccion, $calcular, $conLimite),
            ];
        }

        $horas = array_map(Fecha::hora(...), $dia->inicios);
        $sirve = in_array($eleccion->hora, $horas, true);
        $elegido = [...$elegido, 'dia' => $dia->fecha, 'hora' => $sirve ? $eleccion->hora : $this->proponer($horas)];

        return [
            'paso' => match (true) {
                $sirve => 'datos',
                $eleccion->paso === 'horas' => 'horas',
                default => 'hora',
            },
            'eleccion' => $elegido,
            'horas' => $horas,
            'pagina' => $this->paginaDe($dia->fecha),
            'avisoPaso' => $sirve || $eleccion->hora === null ? null : 'Esa hora no está libre.',
        ];
    }

    /**
     * La primera desde las nueve.
     *
     * @param  non-empty-list<string>  $horas
     */
    private function proponer(array $horas): string
    {
        return array_find($horas, fn (string $hora): bool => $hora >= self::DESDE) ?? $horas[0];
    }

    /**
     * @param  Calculo  $calcular
     * @return array{calendario: array{dias: list<array{fecha: string, estado: string}>, anterior: int|null, siguiente: int|null}, pronto: array{dia: string, hora: string}|null}
     */
    private function calendario(Eleccion $eleccion, Closure $calcular, bool $conLimite): array
    {
        $limite = Fecha::hoy()->addDays(config()->integer('vidadent.dias_maximo'));
        $pagina = $eleccion->pagina ?? ($eleccion->dia === null ? 1 : $this->paginaDe($eleccion->dia));
        $pagina = max(1, $conLimite ? min($pagina, $this->paginaDe($limite->toDateString())) : $pagina);
        $primero = $this->lunes()->addDays(($pagina - 1) * self::DIAS_POR_PAGINA);
        $ultimo = $primero->addDays(self::DIAS_POR_PAGINA - 1);

        return [
            'calendario' => [
                'dias' => array_map(fn (DiaDisponible $dia): array => [
                    'fecha' => $dia->fecha,
                    'estado' => $dia->color(),
                ], $calcular($primero->toDateString(), $ultimo->toDateString())),
                'anterior' => $pagina > 1 ? $pagina - 1 : null,
                'siguiente' => $conLimite && $ultimo >= $limite ? null : $pagina + 1,
            ],
            'pronto' => $this->pronto($calcular(Fecha::hoy()->toDateString(), $limite->toDateString())),
        ];
    }

    /**
     * @param  list<DiaDisponible>  $dias
     * @return array{dia: string, hora: string}|null
     */
    private function pronto(array $dias): ?array
    {
        $dia = array_find($dias, fn (DiaDisponible $dia): bool => $dia->estado === EstadoDia::Libre);
        $horas = array_map(Fecha::hora(...), $dia->inicios ?? []);

        return $dia === null || $horas === [] ? null : ['dia' => $dia->fecha, 'hora' => $this->proponer($horas)];
    }

    private function paginaDe(string $fecha): int
    {
        return 1 + intdiv((int) $this->lunes()->diffInDays(Fecha::dia($fecha)), self::DIAS_POR_PAGINA);
    }

    private function lunes(): CarbonImmutable
    {
        return Fecha::hoy()->startOfWeek(CarbonImmutable::MONDAY);
    }

    private function alcanzoElTope(User $user): bool
    {
        return Cita::pendientes()->whereRelation('paciente', 'user_id', $user->id)->count()
            >= config()->integer('vidadent.citas_pendientes');
    }
}
