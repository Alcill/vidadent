<?php

namespace App\Actions;

use App\Enums\EstadoCita;
use App\Enums\EstadoDia;
use App\Enums\ModoReserva;
use App\Exceptions\HoraOcupada;
use App\Exceptions\ReservaRechazada;
use App\Exceptions\TopeDeCitas;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Services\Disponibilidad;
use App\Support\CandadoDePersona;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ReservarCita
{
    private const CRUCE = '23P01';

    private const BLOQUEO_MUTUO = '40P01';

    public function __construct(private Disponibilidad $disponibilidad) {}

    public function handle(Paciente $paciente, Odontologo $odontologo, Servicio $servicio, CarbonInterface $inicio, ?User $autor): Cita
    {
        if ($autor !== null) {
            Gate::forUser($autor)->authorize('create', [Cita::class, $paciente, $odontologo]);
        }

        $inicio = CarbonImmutable::instance($inicio)->utc()->startOfSecond();
        $modo = $autor === null || $autor->esPaciente() ? ModoReserva::Paciente : ModoReserva::Odontologo;

        try {
            return DB::transaction(
                fn (): Cita => $this->reservar($paciente, $odontologo, $servicio, $inicio, $autor, $modo),
                attempts: 3,
            );
        } catch (QueryException $e) {
            throw in_array($e->getCode(), [self::CRUCE, self::BLOQUEO_MUTUO], true) ? new HoraOcupada : $e;
        }
    }

    private function reservar(Paciente $paciente, Odontologo $odontologo, Servicio $servicio, CarbonImmutable $inicio, ?User $autor, ModoReserva $modo): Cita
    {
        CandadoDePersona::tomar($paciente);
        $paciente = Paciente::whereKey($paciente->id)->lockForUpdate()->firstOrFail();
        Odontologo::whereKey($odontologo->id)->sharedLock()->firstOrFail();
        $servicio = Servicio::whereKey($servicio->id)->sharedLock()->firstOrFail();

        if (! $servicio->activo) {
            throw new ReservaRechazada('Ese servicio ya no está disponible.');
        }

        $fin = $inicio->addMinutes($servicio->duracion_minutos);
        $this->comprobarHora($odontologo, $servicio, $inicio, $fin, $modo);

        if ($modo === ModoReserva::Paciente) {
            $this->comprobarTope($paciente);
        }

        $datos = [
            'paciente_id' => $paciente->id,
            'odontologo_id' => $odontologo->id,
            'servicio_id' => $servicio->id,
            'inicio' => $inicio,
            'fin' => $fin,
            'estado' => EstadoCita::Reservada,
        ];
        $cita = Cita::forceCreate([...$datos, 'creada_por' => $autor?->id]);

        HistorialCita::forceCreate([
            'cita_id' => $cita->id,
            'accion' => 'reservada',
            'despues' => $datos,
            'user_id' => $autor?->id,
            'creado_en' => now(),
        ]);

        return $cita;
    }

    private function comprobarHora(Odontologo $odontologo, Servicio $servicio, CarbonImmutable $inicio, CarbonImmutable $fin, ModoReserva $modo): void
    {
        $fecha = Fecha::local($inicio)->toDateString();
        [$dia] = $this->disponibilidad->calcular($odontologo, $servicio, $fecha, $fecha, $modo);

        if ($dia->estado === EstadoDia::FueraDeRango) {
            throw new ReservaRechazada('Esa fecha no se puede reservar.');
        }

        if (array_any($dia->inicios, fn (CarbonImmutable $libre): bool => $libre->equalTo($inicio))) {
            return;
        }

        $ocupada = Cita::whereBelongsTo($odontologo)
            ->where('estado', '<>', EstadoCita::Cancelada)
            ->where('inicio', '<', $fin)
            ->where('fin', '>', $inicio)
            ->exists();

        throw $ocupada ? new HoraOcupada : new ReservaRechazada('Esa hora no está disponible.');
    }

    private function comprobarTope(Paciente $paciente): void
    {
        $tope = config()->integer('vidadent.citas_pendientes');
        $pendientes = Cita::pendientes()
            ->whereIn('paciente_id', $paciente->deLaMismaPersona()->select('id'))
            ->count();

        if ($pendientes >= $tope) {
            throw new TopeDeCitas($tope);
        }
    }
}
