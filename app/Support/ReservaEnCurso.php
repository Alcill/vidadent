<?php

namespace App\Support;

use App\Enums\EstadoCita;
use App\Models\Cita;
use Illuminate\Contracts\Session\Session;

class ReservaEnCurso
{
    private const MINUTOS = 30;

    public function __construct(private Session $sesion) {}

    /**
     * Tal como los escribió.
     *
     * @return array{nombre: string, celular: string}|null
     */
    public function datos(): ?array
    {
        return $this->sesion->get('reserva.datos');
    }

    public function guardar(string $nombre, string $celular): void
    {
        $this->sesion->put('reserva.datos', ['nombre' => $nombre, 'celular' => $celular]);
    }

    public function terminar(Cita $cita): void
    {
        $this->sesion->forget('reserva.datos');
        $this->sesion->put('reserva.lista', [
            'cita' => $cita->id,
            'hasta' => now()->addMinutes(self::MINUTOS)->getTimestamp(),
        ]);
    }

    public function lista(): ?Cita
    {
        $lista = $this->sesion->get('reserva.lista');

        return $lista === null || $lista['hasta'] <= now()->getTimestamp()
            ? null
            : Cita::with(['servicio', 'paciente'])->whereKey($lista['cita'])->first();
    }

    /**
     * El segundo toque del botón.
     */
    public function yaReservo(Eleccion $eleccion): bool
    {
        $cita = $this->lista();

        return $cita !== null
            && $cita->estado === EstadoCita::Reservada
            && $cita->servicio_id === $eleccion->servicio?->id
            && $cita->inicio->equalTo($eleccion->inicio());
    }
}
