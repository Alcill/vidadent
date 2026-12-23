<?php

namespace App\Actions;

use App\Exceptions\PersonaRechazada;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Support\CandadoDePersona;
use App\Support\DatosDeInvitado;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class ReservarSinCuenta
{
    public function __construct(private ReservarCita $reservar) {}

    /**
     * El correo ya está comprobado.
     */
    public function handle(DatosDeInvitado $datos, Odontologo $odontologo, Servicio $servicio, CarbonInterface $inicio): Cita
    {
        return DB::transaction(function () use ($datos, $odontologo, $servicio, $inicio): Cita {
            CandadoDePersona::porCorreo($datos->correo);

            return $this->reservar->handle($this->ficha($datos), $odontologo, $servicio, $inicio, null);
        });
    }

    private function ficha(DatosDeInvitado $datos): Paciente
    {
        $cuenta = User::where('email', $datos->correo)->first();

        if ($cuenta?->esPaciente()) {
            if ($cuenta->estaSuspendida()) {
                throw new PersonaRechazada('No podemos reservar con ese correo. Comunícate con el consultorio.');
            }

            if ($cuenta->hasVerifiedEmail()) {
                return $this->buscar($datos, $cuenta->pacientes()->getQuery()) ?? $this->crear($datos, $cuenta);
            }
        }

        $ficha = $this->buscar($datos, Paciente::whereNull('user_id')->where('correo', $datos->correo));
        $ficha?->update(['telefono' => $datos->telefono]);

        return $ficha ?? $this->crear($datos, null);
    }

    /**
     * @param  Builder<Paciente>  $consulta
     */
    private function buscar(DatosDeInvitado $datos, Builder $consulta): ?Paciente
    {
        return $consulta->whereRaw('lower(nombre) = lower(?)', [$datos->nombre])->orderByDesc('es_titular')->orderBy('id')->first();
    }

    private function crear(DatosDeInvitado $datos, ?User $cuenta): Paciente
    {
        $ficha = new Paciente(['nombre' => $datos->nombre, 'telefono' => $datos->telefono]);
        $ficha->user_id = $cuenta?->id;
        $ficha->correo = $cuenta === null ? $datos->correo : null;
        $ficha->save();

        return $ficha;
    }
}
