<?php

namespace App\Services;

use App\Enums\EstadoDia;
use App\Enums\ModoReserva;
use App\Exceptions\HoraOcupada;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Servicio;
use App\Models\User;
use App\Support\Eleccion;
use App\Support\Fecha;
use App\Support\ReservaEnCurso;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;

class AsistenteDeReserva
{
    public function __construct(
        private Consultorio $consultorio,
        private Disponibilidad $disponibilidad,
        private CodigoDeReserva $codigo,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function pagina(Eleccion $eleccion, ?User $user, ReservaEnCurso $enCurso): array
    {
        $odontologo = $this->consultorio->odontologo();
        $servicios = $this->servicios();
        $base = [
            'conCuenta' => $user !== null,
            'servicios' => $servicios,
            'eleccion' => ['servicio' => $eleccion->servicio?->id, 'dia' => null, 'hora' => null],
            'contacto' => $this->consultorio->contacto(),
        ];

        if ($odontologo === null || $servicios === []) {
            return [...$base, 'paso' => 'cerrado'];
        }

        if ($user !== null && $this->alcanzoElTope($user)) {
            return [...$base, 'paso' => 'tope'];
        }

        if ($eleccion->servicio === null) {
            return [...$base, 'paso' => 'servicio', 'sugerido' => $this->sugerido($servicios)];
        }

        if ($eleccion->dia === null) {
            return [...$base, 'paso' => 'dia', 'calendario' => $this->calendario($odontologo, $eleccion)];
        }

        $horas = $this->horas($odontologo, $eleccion->servicio, $eleccion->dia);

        if ($horas === []) {
            return [
                ...$base,
                'paso' => 'dia',
                'calendario' => $this->calendario($odontologo, $eleccion),
                'avisoPaso' => 'Ese día ya no tiene lugar. Elige otro.',
            ];
        }

        $base['eleccion']['dia'] = $eleccion->dia;

        if ($eleccion->hora === null || ! in_array($eleccion->hora, $horas, true)) {
            return [
                ...$base,
                'paso' => 'hora',
                'horas' => $horas,
                'avisoPaso' => $eleccion->hora === null ? null : (new HoraOcupada)->getMessage(),
            ];
        }

        $base['eleccion']['hora'] = $eleccion->hora;

        return [...$base, ...$this->cierre($eleccion, $user, $enCurso)];
    }

    /**
     * @return array<string, mixed>
     */
    private function cierre(Eleccion $eleccion, ?User $user, ReservaEnCurso $enCurso): array
    {
        if ($user !== null) {
            return ['paso' => 'confirmar', 'persona' => ['nombre' => $user->titular?->nombre, 'telefono' => $user->titular?->telefono]];
        }

        $datos = $enCurso->datos();

        return match (true) {
            $datos === null || $eleccion->paso === 'datos' => ['paso' => 'datos', 'datos' => $datos],
            $enCurso->comprobado() => ['paso' => 'confirmar', 'persona' => ['nombre' => $datos->nombre, 'telefono' => $datos->telefono]],
            $eleccion->paso === 'codigo' => [
                'paso' => 'codigo',
                'correo' => $datos->correo,
                'espera' => $this->codigo->segundosParaReenviar($datos->correo),
            ],
            default => ['paso' => 'datos', 'datos' => $datos],
        };
    }

    /**
     * @return list<array{id: int, nombre: string, duracion: int, precio: string|null}>
     */
    public function servicios(): array
    {
        return array_values(Servicio::activos()->get()->map(fn (Servicio $servicio): array => [
            'id' => $servicio->id,
            'nombre' => $servicio->nombre,
            'duracion' => $servicio->duracion_minutos,
            'precio' => $servicio->precio,
        ])->all());
    }

    private function alcanzoElTope(User $user): bool
    {
        return Cita::pendientes()->whereRelation('paciente', 'user_id', $user->id)->count()
            >= config()->integer('vidadent.citas_pendientes');
    }

    /**
     * @param  list<array{id: int, nombre: string, duracion: int, precio: string|null}>  $servicios
     */
    private function sugerido(array $servicios): ?string
    {
        return array_find($servicios, fn (array $s): bool => Str::startsWith(Str::lower($s['nombre']), 'consulta'))['nombre'] ?? null;
    }

    /**
     * @return list<string>
     */
    private function horas(Odontologo $odontologo, Servicio $servicio, string $dia): array
    {
        [$resultado] = $this->disponibilidad->calcular($odontologo, $servicio, $dia, $dia, ModoReserva::Paciente);

        return array_map(Fecha::hora(...), $resultado->inicios);
    }

    /**
     * @return array{mes: string, anterior: string|null, siguiente: string|null, dias: list<array{fecha: string, estado: string}>}
     */
    private function calendario(Odontologo $odontologo, Eleccion $eleccion): array
    {
        /** @var Servicio $servicio */
        $servicio = $eleccion->servicio;
        $primero = Fecha::hoy()->addDays(config()->integer('vidadent.dias_minimo'))->startOfMonth();
        $ultimo = Fecha::hoy()->addDays(config()->integer('vidadent.dias_maximo'))->startOfMonth();
        $pedido = $eleccion->mes ?? ($eleccion->dia === null ? null : substr($eleccion->dia, 0, 7));
        $mes = $pedido === null ? $primero : Fecha::dia("{$pedido}-01")->max($primero)->min($ultimo);
        $dias = $this->dias($odontologo, $servicio, $mes);

        if ($pedido === null && $mes < $ultimo && ! array_any($dias, fn (array $dia): bool => in_array($dia['estado'], ['libre', 'pocas'], true))) {
            $mes = $mes->addMonth();
            $dias = $this->dias($odontologo, $servicio, $mes);
        }

        return [
            'mes' => $mes->format('Y-m'),
            'anterior' => $mes > $primero ? $mes->subMonth()->format('Y-m') : null,
            'siguiente' => $mes < $ultimo ? $mes->addMonth()->format('Y-m') : null,
            'dias' => $dias,
        ];
    }

    /**
     * @return list<array{fecha: string, estado: string}>
     */
    private function dias(Odontologo $odontologo, Servicio $servicio, CarbonImmutable $mes): array
    {
        return array_map(fn (DiaDisponible $dia): array => [
            'fecha' => $dia->fecha,
            'estado' => match ($dia->estado) {
                EstadoDia::Libre => $dia->porcentajeOcupado < 50 ? 'libre' : 'pocas',
                EstadoDia::Completo => 'lleno',
                EstadoDia::Cerrado => 'cerrado',
                EstadoDia::FueraDeRango => 'fuera',
            },
        ], $this->disponibilidad->calcular($odontologo, $servicio, $mes->toDateString(), $mes->endOfMonth()->toDateString(), ModoReserva::Paciente));
    }
}
