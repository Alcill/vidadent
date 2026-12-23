<?php

namespace App\Actions;

use App\Enums\EstadoCita;
use App\Exceptions\HoraOcupada;
use App\Exceptions\ReservaRechazada;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\User;
use App\Services\Disponibilidad;
use App\Support\CandadosDeCita;
use App\Support\ChoqueEnBase;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class MoverCita
{
    public function __construct(private Disponibilidad $disponibilidad) {}

    public function handle(Cita $cita, CarbonInterface $inicio, User $autor): Cita
    {
        Gate::forUser($autor)->authorize('gestionar', $cita);

        $inicio = CarbonImmutable::instance($inicio)->utc()->startOfSecond();

        try {
            return DB::transaction(fn (): Cita => $this->mover($cita, $inicio, $autor), attempts: 3);
        } catch (QueryException $e) {
            throw ChoqueEnBase::es($e) ? new HoraOcupada : $e;
        }
    }

    private function mover(Cita $cita, CarbonImmutable $inicio, User $autor): Cita
    {
        CandadosDeCita::tomar($cita->paciente, $cita->odontologo_id, $cita->servicio_id);
        $cita = Cita::whereKey($cita->id)->lockForUpdate()->firstOrFail();

        if (! $cita->porEmpezar()) {
            throw new ReservaRechazada($cita->estado === EstadoCita::Cancelada
                ? 'Esa cita ya estaba cancelada.'
                : 'Esa cita ya empezó. No se puede mover.');
        }

        if ($cita->inicio->equalTo($inicio)) {
            throw new ReservaRechazada('La cita ya está a esa hora.');
        }

        $fin = $inicio->addMinutes($cita->minutos());
        $this->comprobarHora($cita, $inicio, $fin);

        $antes = ['inicio' => $cita->inicio, 'fin' => $cita->fin];
        $despues = ['inicio' => $inicio, 'fin' => $fin];
        $cita->forceFill($despues)->save();

        HistorialCita::forceCreate([
            'cita_id' => $cita->id,
            'accion' => 'movida',
            'antes' => $antes,
            'despues' => $despues,
            'user_id' => $autor->id,
            'creado_en' => now(),
        ]);

        return $cita;
    }

    private function comprobarHora(Cita $cita, CarbonImmutable $inicio, CarbonImmutable $fin): void
    {
        $fecha = Fecha::local($inicio)->toDateString();
        [$dia] = $this->disponibilidad->paraMover($cita, $fecha, $fecha);

        if (array_any($dia->inicios, fn (CarbonImmutable $libre): bool => $libre->equalTo($inicio))) {
            return;
        }

        throw Cita::ocupada($cita->odontologo_id, $inicio, $fin)->whereKeyNot($cita->id)->exists()
            ? new HoraOcupada
            : new ReservaRechazada('Esa hora no está disponible.');
    }
}
