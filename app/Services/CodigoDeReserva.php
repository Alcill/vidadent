<?php

namespace App\Services;

use App\Enums\TipoEvento;
use App\Exceptions\CodigoRechazado;
use App\Notifications\CodigoParaReservar;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Throwable;

class CodigoDeReserva
{
    public function __construct(private RegistroDeSeguridad $registro) {}

    public function enviar(string $sesion, string $correo): void
    {
        if (RateLimiter::tooManyAttempts(self::claveDeEnvios($correo), config()->integer('vidadent.codigos_por_hora'))) {
            $this->registro->anotarLimite('codigo-de-reserva', null, request()->ip(), TipoEvento::LimiteCodigos);

            throw new CodigoRechazado('Ya enviamos varios códigos a ese correo. Espera una hora y vuelve a intentarlo.');
        }

        $espera = now()->addSeconds(config()->integer('vidadent.codigo_segundos_reenvio'));

        if (! Cache::add(self::claveDeEspera($correo), $espera->getTimestamp(), $espera)) {
            throw new CodigoRechazado('Espera un minuto antes de pedir otro código.');
        }

        $codigo = str_pad((string) random_int(0, 999_999), 6, '0', STR_PAD_LEFT);

        try {
            Notification::route('mail', $correo)->notify(new CodigoParaReservar($codigo));
        } catch (Throwable $e) {
            Cache::forget(self::claveDeEspera($correo));
            report($e);

            throw new CodigoRechazado('No pudimos enviar el código. Inténtalo otra vez.');
        }

        RateLimiter::hit(self::claveDeEnvios($correo), 3600);

        $vence = now()->addMinutes(config()->integer('vidadent.codigo_minutos'));
        Cache::put(self::clave($sesion), [
            'correo' => $correo,
            'huella' => $this->huella($sesion, $correo, $codigo),
            'intentos' => 0,
            'vence' => $vence->getTimestamp(),
        ], $vence);
    }

    public function anular(string $sesion): void
    {
        Cache::forget(self::clave($sesion));
    }

    public function pendiente(string $sesion, string $correo): bool
    {
        return $this->leer($sesion, $correo) !== null;
    }

    public function segundosParaReenviar(string $correo): int
    {
        $hasta = Cache::get(self::claveDeEspera($correo));

        return is_numeric($hasta) ? max(0, (int) $hasta - now()->getTimestamp()) : 0;
    }

    public function comprobar(string $sesion, string $correo, string $codigo): void
    {
        Cache::lock(self::clave($sesion).':turno', 10)->block(5, function () use ($sesion, $correo, $codigo): void {
            $guardado = $this->leer($sesion, $correo);

            if ($guardado === null) {
                throw new CodigoRechazado('Ese código ya no sirve. Pide uno nuevo.');
            }

            if (hash_equals($guardado['huella'], $this->huella($sesion, $correo, $codigo))) {
                $this->anular($sesion);

                return;
            }

            $this->contarFallo($sesion, $guardado);
        });
    }

    /**
     * @param  array{correo: string, huella: string, intentos: int, vence: int}  $guardado
     */
    private function contarFallo(string $sesion, array $guardado): never
    {
        $quedan = config()->integer('vidadent.codigo_intentos') - $guardado['intentos'] - 1;

        if ($quedan <= 0) {
            $this->anular($sesion);
            $this->registro->anotarLimite('codigo-de-reserva', null, request()->ip(), TipoEvento::LimiteCodigos);

            throw new CodigoRechazado('Ese código no es, y ya no quedan intentos. Pide uno nuevo.');
        }

        Cache::put(self::clave($sesion), [...$guardado, 'intentos' => $guardado['intentos'] + 1], CarbonImmutable::createFromTimestamp($guardado['vence']));

        throw new CodigoRechazado($quedan === 1 ? 'Ese código no es. Te queda 1 intento.' : "Ese código no es. Te quedan {$quedan} intentos.");
    }

    /**
     * @return array{correo: string, huella: string, intentos: int, vence: int}|null
     */
    private function leer(string $sesion, string $correo): ?array
    {
        /** @var array{correo: string, huella: string, intentos: int, vence: int}|null $guardado */
        $guardado = Cache::get(self::clave($sesion));

        return $guardado !== null && hash_equals($guardado['correo'], $correo) ? $guardado : null;
    }

    private function huella(string $sesion, string $correo, string $codigo): string
    {
        return hash_hmac('sha256', "{$sesion}|{$correo}|{$codigo}", config()->string('app.key'));
    }

    private static function clave(string $sesion): string
    {
        return "codigo-reserva:{$sesion}";
    }

    private static function claveDeEnvios(string $correo): string
    {
        return 'codigos-enviados:'.hash('sha256', $correo);
    }

    private static function claveDeEspera(string $correo): string
    {
        return 'codigo-reserva-espera:'.hash('sha256', $correo);
    }
}
