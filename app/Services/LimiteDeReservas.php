<?php

namespace App\Services;

use App\Enums\TipoEvento;
use Illuminate\Support\Facades\RateLimiter;

class LimiteDeReservas
{
    private const HORA = 3600;

    public function __construct(private RegistroDeSeguridad $registro) {}

    /**
     * Aparta un lugar antes de reservar.
     */
    public function apartar(string $ip): bool
    {
        if (RateLimiter::tooManyAttempts($this->errores($ip), config()->integer('vidadent.errores_por_conexion'))) {
            return $this->rechazar($ip);
        }

        if (RateLimiter::hit($this->reservas($ip), self::HORA) > config()->integer('vidadent.reservas_por_conexion')) {
            RateLimiter::decrement($this->reservas($ip));

            return $this->rechazar($ip);
        }

        return true;
    }

    public function fallo(string $ip): void
    {
        RateLimiter::decrement($this->reservas($ip));
        RateLimiter::hit($this->errores($ip), self::HORA);
    }

    private function rechazar(string $ip): false
    {
        $this->registro->anotarLimite('reservas-por-conexion', null, $ip, TipoEvento::LimiteReservas);

        return false;
    }

    private function reservas(string $ip): string
    {
        return "reservas-sin-cuenta:{$ip}";
    }

    private function errores(string $ip): string
    {
        return "reservas-con-error:{$ip}";
    }
}
