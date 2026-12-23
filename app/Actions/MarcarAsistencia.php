<?php

namespace App\Actions;

use App\Enums\EstadoCita;
use App\Exceptions\MarcaRechazada;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;

class MarcarAsistencia
{
    public function handle(Cita $cita, EstadoCita $estado, User $autor): Cita
    {
        Gate::forUser($autor)->authorize('gestionar', $cita);

        if (! in_array($estado, [EstadoCita::Atendida, EstadoCita::NoAsistio], true)) {
            throw new InvalidArgumentException('Solo se marca atendida o no asistió.');
        }

        return DB::transaction(function () use ($cita, $estado, $autor): Cita {
            $cita = Cita::whereKey($cita->id)->lockForUpdate()->firstOrFail();

            if ($cita->estado === EstadoCita::Cancelada) {
                throw new MarcaRechazada('Esa cita está cancelada.');
            }

            if ($cita->inicio > now()) {
                throw new MarcaRechazada('Esa cita todavía no empieza.');
            }

            if ($cita->estado === $estado) {
                return $cita;
            }

            $antes = $cita->estado;
            $cita->forceFill(['estado' => $estado])->save();

            HistorialCita::forceCreate([
                'cita_id' => $cita->id,
                'accion' => $estado->value,
                'antes' => ['estado' => $antes],
                'despues' => ['estado' => $estado],
                'user_id' => $autor->id,
                'creado_en' => now(),
            ]);

            return $cita;
        });
    }
}
