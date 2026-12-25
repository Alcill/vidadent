<?php

namespace App\Services;

use App\Enums\EstadoAviso;
use App\Enums\TipoAviso;
use App\Exceptions\AvisoFallido;
use App\Exceptions\ReenvioRechazado;
use App\Jobs\EnviarAviso;
use App\Models\Aviso;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\User;
use App\Support\Fecha;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class AvisosDelOdontologo
{
    private const ESPERA = 'lista-reenviada';

    private const SIN_CITAS = 'Hoy no hay citas. No se envió nada.';

    public function __construct(
        private Consultorio $consultorio,
        private ListaDelDia $lista,
        private CarteroDeAvisos $cartero,
    ) {}

    public function reservada(Cita $cita): void
    {
        $this->porCita($cita, TipoAviso::Reserva);
    }

    public function cancelada(Cita $cita): void
    {
        $this->porCita($cita, TipoAviso::Cancelacion);
    }

    /**
     * Se intenta cada minuto, sale una vez.
     */
    public function listaDeLaManana(): bool
    {
        $odontologo = $this->consultorio->odontologo();

        if ($odontologo === null || ! CarteroDeAvisos::horaDeLista()) {
            return false;
        }

        $hoy = Fecha::hoy();
        $clave = "lista:{$odontologo->id}:{$hoy->toDateString()}";

        if (Cache::has("sin-{$clave}") || Aviso::where('clave', $clave)->exists()) {
            return false;
        }

        if (! $this->lista->hayCitas($odontologo)) {
            Cache::put("sin-{$clave}", true, $hoy->addDay());

            return false;
        }

        $aviso = $this->crear(TipoAviso::Lista, $odontologo, $clave);

        if ($aviso === null) {
            return false;
        }

        try {
            Bus::dispatch(new EnviarAviso($aviso->id));
        } catch (Throwable $e) {
            Aviso::whereKey($aviso->id)->where('intentos', 0)->delete();

            throw $e;
        }

        return true;
    }

    /**
     * Sale en el momento, sin cola.
     *
     * @throws ReenvioRechazado
     */
    public function reenviarLista(User $quien): Aviso
    {
        $odontologo = $this->consultorio->odontologo();

        if ($odontologo === null) {
            throw new ReenvioRechazado('Falta la cuenta del odontólogo.');
        }

        if (! $this->lista->hayCitas($odontologo)) {
            throw new ReenvioRechazado(self::SIN_CITAS);
        }

        $segundos = config()->integer('vidadent.segundos_entre_reenvios');

        if (! Cache::add(self::ESPERA, now()->addSeconds($segundos)->getTimestamp(), $segundos)) {
            throw new ReenvioRechazado('Espera un momento para reenviarla otra vez.');
        }

        $aviso = Aviso::forceCreate([
            'odontologo_id' => $odontologo->id,
            'pedido_por' => $quien->id,
            'tipo' => TipoAviso::ListaReenviada,
            'clave' => 'reenvio:'.Str::ulid(),
            'creado_en' => now(),
        ]);

        try {
            $this->cartero->enviar($aviso->id);
        } catch (AvisoFallido) {
            // Queda anotado como fallido
        }

        return $aviso->fresh() ?? throw new ReenvioRechazado(self::SIN_CITAS);
    }

    public function segundosParaReenviar(): int
    {
        return max(0, (int) Cache::get(self::ESPERA) - now()->getTimestamp());
    }

    /**
     * Un fallo aquí no toca la reserva.
     */
    private function porCita(Cita $cita, TipoAviso $tipo): void
    {
        try {
            $odontologo = $cita->odontologo;

            if (! $odontologo->avisar_reservas) {
                return;
            }

            $aviso = $this->crear($tipo, $odontologo, "{$tipo->value}:{$cita->id}", $cita);

            if ($aviso !== null) {
                $this->encolar($aviso);
            }
        } catch (Throwable $e) {
            report($e);
        }
    }

    private function encolar(Aviso $aviso): void
    {
        try {
            Bus::dispatch(new EnviarAviso($aviso->id));
        } catch (Throwable $e) {
            Aviso::whereKey($aviso->id)->where('intentos', 0)->update([
                'estado' => EstadoAviso::Fallido,
                'error' => 'No entró en la cola de envío.',
            ]);

            throw $e;
        }
    }

    private function crear(TipoAviso $tipo, Odontologo $odontologo, string $clave, ?Cita $cita = null): ?Aviso
    {
        try {
            return DB::transaction(fn (): Aviso => Aviso::forceCreate([
                'odontologo_id' => $odontologo->id,
                'cita_id' => $cita?->id,
                'tipo' => $tipo,
                'clave' => $clave,
                'creado_en' => now(),
            ]));
        } catch (UniqueConstraintViolationException) {
            return null;
        }
    }
}
