<?php

namespace App\Actions;

use App\Exceptions\TelefonoRepetido;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AnotarCita
{
    private const FICHAS = 5;

    public function __construct(private ReservarCita $reservar) {}

    public function conFicha(Paciente $paciente, Odontologo $odontologo, Servicio $servicio, CarbonInterface $inicio, User $autor): Cita
    {
        return $this->reservar->handle($paciente, $odontologo, $servicio, $inicio, $autor);
    }

    public function conFichaNueva(string $nombre, string $telefono, bool $aunqueSeRepita, Odontologo $odontologo, Servicio $servicio, CarbonInterface $inicio, User $autor): Cita
    {
        Gate::forUser($autor)->authorize('create', Paciente::class);

        if (! $aunqueSeRepita) {
            $fichas = Paciente::where('telefono', $telefono)->orderBy('nombre')->limit(self::FICHAS)->get();

            if ($fichas->isNotEmpty()) {
                throw new TelefonoRepetido($fichas);
            }
        }

        return DB::transaction(fn (): Cita => $this->reservar->handle(
            Paciente::create(['nombre' => $nombre, 'telefono' => $telefono]),
            $odontologo,
            $servicio,
            $inicio,
            $autor,
        ));
    }
}
