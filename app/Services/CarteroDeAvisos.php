<?php

namespace App\Services;

use App\Enums\EstadoAviso;
use App\Enums\EstadoCita;
use App\Enums\TipoAviso;
use App\Exceptions\AvisoFallido;
use App\Models\Aviso;
use App\Notifications\CitaDelPaciente;
use App\Support\DestinoDeCorreo;
use App\Support\FalloDeCorreo;
use App\Support\Fecha;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification as Envio;
use Throwable;

class CarteroDeAvisos
{
    public function __construct(private ListaDelDia $lista) {}

    public static function horaDeLista(): bool
    {
        $hora = Fecha::hora(now());

        return $hora >= config()->string('vidadent.lista_desde') && $hora <= config()->string('vidadent.lista_hasta');
    }

    /**
     * El candado evita el doble envío.
     *
     * @throws AvisoFallido
     */
    public function enviar(int $id): bool
    {
        $fallo = null;

        $salio = DB::transaction(function () use ($id, &$fallo): bool {
            $aviso = Aviso::whereKey($id)->lockForUpdate()->first();

            if ($aviso === null || $aviso->estado === EstadoAviso::Enviado) {
                return false;
            }

            if ($this->llegaTarde($aviso)) {
                $aviso->forceFill([
                    'estado' => EstadoAviso::Fallido,
                    'error' => $aviso->error ?? 'No salió a tiempo, el envío estaba detenido.',
                ])->save();

                return false;
            }

            $correo = $this->correo($aviso);

            if ($correo === null) {
                $aviso->delete();

                return false;
            }

            $fallo = $this->entregar($aviso->odontologo->correoDeAvisos(), $correo);
            $aviso->forceFill([
                'estado' => $fallo === null ? EstadoAviso::Enviado : EstadoAviso::Fallido,
                'intentos' => $aviso->intentos + 1,
                'error' => $fallo,
                'enviado_en' => $fallo === null ? now() : null,
            ])->save();

            return $fallo === null;
        });

        if ($fallo !== null) {
            throw new AvisoFallido($fallo);
        }

        return $salio;
    }

    private function llegaTarde(Aviso $aviso): bool
    {
        return $aviso->tipo === TipoAviso::Lista
            && ! (self::horaDeLista() && Fecha::local($aviso->creado_en)->isSameDay(Fecha::hoy()));
    }

    /**
     * Nulo si ya no hace falta.
     */
    private function correo(Aviso $aviso): ?Notification
    {
        $cita = $aviso->cita?->load(['paciente', 'servicio']);

        return match ($aviso->tipo) {
            TipoAviso::Lista, TipoAviso::ListaReenviada => $this->lista->correo($aviso->odontologo),
            TipoAviso::Reserva => $cita === null || $cita->estado === EstadoCita::Cancelada ? null : new CitaDelPaciente($cita, cancelada: false),
            TipoAviso::Cancelacion => $cita === null ? null : new CitaDelPaciente($cita, cancelada: true),
        };
    }

    private function entregar(string $destino, Notification $correo): ?string
    {
        if (! DestinoDeCorreo::sale($destino)) {
            return 'El correo de avisos es de ejemplo y no recibe nada.';
        }

        try {
            Envio::route('mail', $destino)->notifyNow($correo);
        } catch (Throwable $e) {
            return FalloDeCorreo::explicar($e);
        }

        return null;
    }
}
