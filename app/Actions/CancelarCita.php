<?php

namespace App\Actions;

use App\Enums\EstadoCita;
use App\Exceptions\CancelacionRechazada;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CancelarCita
{
    public function handle(Cita $cita, ?User $autor): Cita
    {
        if ($autor !== null) {
            Gate::forUser($autor)->authorize('cancel', $cita);
        }

        return DB::transaction(function () use ($cita, $autor): Cita {
            $cita = Cita::whereKey($cita->id)->lockForUpdate()->firstOrFail();

            if ($cita->estado !== EstadoCita::Reservada) {
                throw new CancelacionRechazada($cita->estado === EstadoCita::Cancelada
                    ? 'Esa cita ya estaba cancelada.'
                    : 'Esa cita ya no se puede cancelar.');
            }

            if ($autor !== null && ! $autor->esPaciente()) {
                if (! $cita->porEmpezar()) {
                    throw new CancelacionRechazada('Esa cita ya empezó. Márcala como atendida o como no asistió.');
                }
            } elseif (! $cita->sePuedeCancelar()) {
                $horas = config()->integer('vidadent.horas_para_cancelar');

                throw new CancelacionRechazada("Faltan menos de {$horas} horas. Para cancelar, llama al consultorio.");
            }

            $cita->forceFill(['estado' => EstadoCita::Cancelada])->save();

            HistorialCita::forceCreate([
                'cita_id' => $cita->id,
                'accion' => 'cancelada',
                'antes' => ['estado' => EstadoCita::Reservada],
                'despues' => ['estado' => EstadoCita::Cancelada],
                'user_id' => $autor?->id,
                'creado_en' => now(),
            ]);

            return $cita;
        });
    }
}
