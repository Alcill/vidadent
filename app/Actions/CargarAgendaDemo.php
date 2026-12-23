<?php

namespace App\Actions;

use App\Enums\ModoReserva;
use App\Exceptions\ReservaRechazada;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Services\Consultorio;
use App\Services\Disponibilidad;
use App\Support\DatosDeInvitado;
use App\Support\Fecha;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Random\Engine\Mt19937;
use Random\Randomizer;

class CargarAgendaDemo
{
    private const NOMBRES = ['Marisol', 'Jorge', 'Delia', 'Hugo', 'Nora', 'Iván', 'Teresa', 'Lucía', 'Rodrigo', 'Elena', 'Marco', 'Silvia', 'Pablo', 'Carla', 'Andrés', 'Rosa'];

    private const APELLIDOS = ['Vaca', 'Cuéllar', 'Romero', 'Peña', 'Aguilera', 'Soruco', 'Méndez', 'Rojas', 'Salvatierra', 'Suárez', 'Ortiz', 'Flores', 'Justiniano'];

    private const OCUPACION = [10, 25, 45, 65, 85, 100];

    private int $creadas = 0;

    public function __construct(
        private Consultorio $consultorio,
        private Disponibilidad $disponibilidad,
        private ReservarSinCuenta $reservar,
    ) {}

    public function handle(): int
    {
        if (Paciente::whereLike('correo', 'demo-%@example.com')->exists()) {
            return 0;
        }

        $odontologo = $this->consultorio->odontologo();
        $servicios = Servicio::activos()->get();

        if ($odontologo === null || $servicios->isEmpty()) {
            throw new ReservaRechazada('Falta un odontólogo o un servicio activo.');
        }

        $azar = new Randomizer(new Mt19937(2027));
        $this->creadas = 0;

        DB::transaction(function () use ($odontologo, $servicios, $azar): void {
            foreach (range(config()->integer('vidadent.dias_minimo'), config()->integer('vidadent.dias_maximo')) as $dias) {
                $this->llenar($odontologo, $servicios, Fecha::hoy()->addDays($dias)->toDateString(), $azar);
            }
        });

        return $this->creadas;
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

            $this->reservar->handle($this->persona(), $odontologo, $servicio, $dia->inicios[$azar->getInt(0, count($dia->inicios) - 1)]);
            $this->creadas++;
        }
    }

    private function persona(): DatosDeInvitado
    {
        $numero = intdiv($this->creadas, config()->integer('vidadent.citas_pendientes'));

        return new DatosDeInvitado(
            self::NOMBRES[$numero % count(self::NOMBRES)].' '.self::APELLIDOS[$numero % count(self::APELLIDOS)],
            '+59100000000',
            sprintf('demo-%03d@example.com', $numero + 1),
        );
    }
}
