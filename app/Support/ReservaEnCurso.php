<?php

namespace App\Support;

use App\Models\Cita;
use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Str;

class ReservaEnCurso
{
    private const MINUTOS = 30;

    public function __construct(private Session $sesion) {}

    public function token(): string
    {
        if (! is_string($this->sesion->get('reserva.token'))) {
            $this->sesion->put('reserva.token', Str::random(40));
        }

        return $this->sesion->get('reserva.token');
    }

    public function datos(): ?DatosDeInvitado
    {
        $datos = $this->sesion->get('reserva.datos');

        return $datos === null ? null : new DatosDeInvitado(...$datos);
    }

    public function guardar(DatosDeInvitado $datos): void
    {
        if ($this->datos()?->correo !== $datos->correo) {
            $this->sesion->forget('reserva.comprobado');
        }

        $this->sesion->put('reserva.datos', (array) $datos);
    }

    public function marcarComprobado(string $correo): void
    {
        $this->sesion->put('reserva.comprobado', ['correo' => $correo, 'hasta' => $this->vence()]);
    }

    public function comprobado(): bool
    {
        $comprobado = $this->sesion->get('reserva.comprobado');
        $datos = $this->datos();

        return $datos !== null
            && $comprobado !== null
            && $comprobado['correo'] === $datos->correo
            && $comprobado['hasta'] > now()->getTimestamp();
    }

    public function terminar(Cita $cita): void
    {
        $datos = $this->sesion->get('reserva.datos');
        $this->sesion->forget('reserva');
        $this->sesion->put('reserva.lista', ['cita' => $cita->id, 'datos' => $datos, 'hasta' => $this->vence()]);
    }

    /**
     * @return array{Cita, ?DatosDeInvitado}|null
     */
    public function lista(): ?array
    {
        $lista = $this->sesion->get('reserva.lista');

        if ($lista === null || $lista['hasta'] <= now()->getTimestamp()) {
            return null;
        }

        $cita = Cita::with(['servicio', 'paciente.user'])->whereKey($lista['cita'])->first();

        return $cita === null ? null : [$cita, $lista['datos'] === null ? null : new DatosDeInvitado(...$lista['datos'])];
    }

    private function vence(): int
    {
        return now()->addMinutes(self::MINUTOS)->getTimestamp();
    }
}
