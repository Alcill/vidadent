<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

class Fecha
{
    public static function dia(string $fecha): CarbonImmutable
    {
        return CarbonImmutable::parse($fecha, self::zona())->startOfDay();
    }

    public static function hoy(): CarbonImmutable
    {
        return self::local(now())->startOfDay();
    }

    public static function local(CarbonInterface $momento): CarbonImmutable
    {
        return CarbonImmutable::instance($momento)->setTimezone(self::zona());
    }

    public static function valida(mixed $fecha): ?string
    {
        return is_string($fecha)
            && preg_match('/^(20\d\d)-(\d\d)-(\d\d)$/D', $fecha, $partes)
            && checkdate((int) $partes[2], (int) $partes[3], (int) $partes[1])
                ? $fecha
                : null;
    }

    public static function larga(CarbonInterface $momento): string
    {
        return self::local($momento)->settings(['locale' => 'es'])->isoFormat('dddd D [de] MMMM [de] YYYY');
    }

    public static function diaCorto(CarbonInterface $momento): string
    {
        return self::local($momento)->settings(['locale' => 'es'])->isoFormat('dddd D [de] MMMM');
    }

    public static function minuto(CarbonInterface $momento): int
    {
        $local = self::local($momento);

        return $local->hour * 60 + $local->minute;
    }

    public static function hora(CarbonInterface $momento): string
    {
        return self::local($momento)->format('H:i');
    }

    public static function rango(CarbonInterface $inicio, CarbonInterface $fin): string
    {
        $desde = self::local($inicio);
        $hasta = self::local($fin);

        if ($desde->equalTo($desde->startOfDay()) && $hasta->equalTo($hasta->startOfDay())) {
            $ultimo = $hasta->subDay();

            return $ultimo <= $desde
                ? self::larga($desde).', todo el día'
                : 'Del '.self::larga($desde).' al '.self::larga($ultimo);
        }

        return self::larga($desde).', de '.self::hora($desde).' a '.self::hora($hasta);
    }

    private static function zona(): string
    {
        return config()->string('vidadent.zona_horaria');
    }
}
