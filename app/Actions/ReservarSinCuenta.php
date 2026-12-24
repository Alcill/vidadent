<?php

namespace App\Actions;

use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Support\CandadoDePersona;
use App\Support\DatosDeInvitado;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class ReservarSinCuenta
{
    public function __construct(private ReservarCita $reservar) {}

    public function handle(DatosDeInvitado $datos, Odontologo $odontologo, Servicio $servicio, CarbonInterface $inicio): Cita
    {
        return DB::transaction(function () use ($datos, $odontologo, $servicio, $inicio): Cita {
            CandadoDePersona::porTelefono($datos->telefono);

            return $this->reservar->handle($this->ficha($datos), $odontologo, $servicio, $inicio, null);
        });
    }

    /**
     * El teléfono no está comprobado, nunca lleva a una cuenta.
     */
    private function ficha(DatosDeInvitado $datos): Paciente
    {
        return Paciente::whereNull('user_id')
            ->where('telefono', $datos->telefono)
            ->whereRaw('lower(nombre) = lower(?)', [$datos->nombre])
            ->orderBy('id')
            ->lockForUpdate()
            ->first()
            ?? Paciente::create(['nombre' => $datos->nombre, 'telefono' => $datos->telefono]);
    }
}
