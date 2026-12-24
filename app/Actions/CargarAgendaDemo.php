<?php

namespace App\Actions;

use App\Enums\EstadoCita;
use App\Enums\ModoReserva;
use App\Exceptions\ReservaRechazada;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Services\Consultorio;
use App\Services\Disponibilidad;
use App\Support\DatosDeInvitado;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Random\Engine\Mt19937;
use Random\Randomizer;

class CargarAgendaDemo
{
    private const NOMBRES = ['Marisol', 'Jorge', 'Delia', 'Hugo', 'Nora', 'Iván', 'Teresa', 'Lucía', 'Rodrigo', 'Elena', 'Marco', 'Silvia', 'Pablo', 'Carla', 'Andrés', 'Rosa'];

    private const APELLIDOS = ['Vaca', 'Cuéllar', 'Romero', 'Peña', 'Aguilera', 'Soruco', 'Méndez', 'Rojas', 'Salvatierra', 'Suárez', 'Ortiz', 'Flores', 'Justiniano'];

    private const OCUPACION = [10, 25, 45, 65, 85, 100];

    private const DIAS_PASADOS = 7;

    private const CORREOS = 'demo-%@example.com';

    private int $creadas = 0;

    private int $pasadas = 0;

    private int $ultimaPersona = 0;

    public function __construct(
        private Consultorio $consultorio,
        private Disponibilidad $disponibilidad,
        private ReservarSinCuenta $reservar,
    ) {}

    public function handle(): int
    {
        $odontologo = $this->consultorio->odontologo();
        $servicios = Servicio::activos()->get();

        if ($odontologo === null || $servicios->isEmpty()) {
            throw new ReservaRechazada('Falta un odontólogo o un servicio activo.');
        }

        $azar = new Randomizer(new Mt19937(2027));
        $this->creadas = $this->pasadas = 0;

        DB::transaction(function () use ($odontologo, $servicios, $azar): void {
            $this->ultimaPersona = (int) Paciente::whereLike('correo', self::CORREOS)
                ->max(DB::raw("coalesce(substring(correo from 'demo-([0-9]+)@'), '0')::int"));
            $llenos = Cita::whereHas('paciente', fn (Builder $p) => $p->whereLike('correo', self::CORREOS))
                ->pluck('inicio')
                ->map(fn (CarbonImmutable $inicio): string => Fecha::local($inicio)->toDateString())
                ->flip();

            foreach (range(-self::DIAS_PASADOS, config()->integer('vidadent.dias_maximo')) as $dias) {
                $dia = Fecha::hoy()->addDays($dias);

                if ($llenos->has($dia->toDateString())) {
                    continue;
                }

                if ($dias < config()->integer('vidadent.dias_minimo')) {
                    $this->llenarVivido($odontologo, $servicios, $dia, $azar);
                } else {
                    $this->llenar($odontologo, $servicios, $dia->toDateString(), $azar);
                }
            }
        });

        return $this->creadas;
    }

    /**
     * Los pacientes no reservan ahí.
     *
     * @param  Collection<int, Servicio>  $servicios
     */
    private function llenarVivido(Odontologo $odontologo, Collection $servicios, CarbonImmutable $dia, Randomizer $azar): void
    {
        foreach ($odontologo->horarios()->where('dia', $dia->dayOfWeekIso)->orderBy('desde')->get() as $tramo) {
            $inicio = $dia->setTimeFromTimeString($tramo->desde);
            $cierre = $dia->setTimeFromTimeString($tramo->hasta);

            while ($inicio < $cierre) {
                $servicio = $servicios[$azar->getInt(0, $servicios->count() - 1)];
                $fin = $inicio->addMinutes($servicio->duracion_minutos);
                $libre = $fin <= $cierre && $azar->getInt(1, 100) <= 80 && ! $this->choca($odontologo, $inicio, $fin);

                if (! $libre) {
                    $inicio = $inicio->addMinutes(30);

                    continue;
                }

                $estado = $this->estadoVivido($fin);
                $this->crearVivida($odontologo, $servicio, $inicio, $fin, $estado);
                $inicio = $estado === EstadoCita::Cancelada ? $inicio->addMinutes(30) : $fin;
            }
        }
    }

    private function choca(Odontologo $odontologo, CarbonImmutable $inicio, CarbonImmutable $fin): bool
    {
        [$inicio, $fin] = [$inicio->utc(), $fin->utc()];

        return Cita::ocupada($odontologo->id, $inicio, $fin)->exists()
            || Bloqueo::whereBelongsTo($odontologo)->where('inicio', '<', $fin)->where('fin', '>', $inicio)->exists();
    }

    private function estadoVivido(CarbonImmutable $fin): EstadoCita
    {
        if ($fin > now()) {
            return EstadoCita::Reservada;
        }

        $this->pasadas++;

        return match ($this->pasadas % 11) {
            4 => EstadoCita::NoAsistio,
            8 => EstadoCita::Cancelada,
            default => EstadoCita::Atendida,
        };
    }

    private function crearVivida(Odontologo $odontologo, Servicio $servicio, CarbonImmutable $inicio, CarbonImmutable $fin, EstadoCita $estado): void
    {
        $paciente = $this->paciente();
        $datos = [
            'paciente_id' => $paciente->id,
            'odontologo_id' => $odontologo->id,
            'servicio_id' => $servicio->id,
            'inicio' => $inicio->utc(),
            'fin' => $fin->utc(),
        ];
        $cita = Cita::forceCreate([...$datos, 'estado' => $estado]);
        $this->creadas++;

        $this->anotar($cita, 'reservada', null, [...$datos, 'estado' => EstadoCita::Reservada], null, $inicio->subDays(3));

        if ($estado !== EstadoCita::Reservada) {
            [$autor, $cuando] = $estado === EstadoCita::Cancelada ? [null, $inicio->subDays(2)] : [$odontologo->user, $fin];
            $this->anotar($cita, $estado->value, ['estado' => EstadoCita::Reservada], ['estado' => $estado], $autor, $cuando);
        }
    }

    /**
     * @param  array<string, mixed>|null  $antes
     * @param  array<string, mixed>  $despues
     */
    private function anotar(Cita $cita, string $accion, ?array $antes, array $despues, ?User $autor, CarbonImmutable $cuando): void
    {
        HistorialCita::forceCreate([
            'cita_id' => $cita->id,
            'accion' => $accion,
            'antes' => $antes,
            'despues' => $despues,
            'user_id' => $autor?->id,
            'creado_en' => $cuando->utc(),
        ]);
    }

    /**
     * @param  Collection<int, Servicio>  $servicios
     */
    private function llenar(Odontologo $odontologo, Collection $servicios, string $fecha, Randomizer $azar): void
    {
        $meta = self::OCUPACION[$azar->getInt(0, count(self::OCUPACION) - 1)];

        while (true) {
            $opciones = $servicios->all();
            $dia = null;

            foreach ($azar->shuffleArray($opciones) as $servicio) {
                [$dia] = $this->disponibilidad->calcular($odontologo, $servicio, $fecha, $fecha, ModoReserva::Paciente);

                if ($dia->inicios !== []) {
                    break;
                }
            }

            if ($dia === null || $dia->inicios === [] || $dia->porcentajeOcupado >= $meta) {
                return;
            }

            $paciente = $this->paciente();
            $this->reservar->handle(
                new DatosDeInvitado($paciente->nombre, $paciente->telefono),
                $odontologo,
                $servicio,
                $dia->inicios[$azar->getInt(0, count($dia->inicios) - 1)],
            );
            $this->creadas++;
        }
    }

    private function paciente(): Paciente
    {
        $apellidos = count(self::APELLIDOS);
        $numero = $this->ultimaPersona + intdiv($this->creadas, 2 * $apellidos) * $apellidos + $this->creadas % $apellidos;

        $correo = sprintf('demo-%03d@example.com', $numero + 1);

        return Paciente::whereNull('user_id')->where('correo', $correo)->first() ?? Paciente::forceCreate([
            'nombre' => self::NOMBRES[$numero % count(self::NOMBRES)].' '.self::APELLIDOS[$numero % count(self::APELLIDOS)],
            'telefono' => sprintf('+5910000%04d', $numero + 1),
            'correo' => $correo,
        ]);
    }
}
