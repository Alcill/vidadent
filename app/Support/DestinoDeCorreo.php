<?php

namespace App\Support;

use Illuminate\Support\Str;

class DestinoDeCorreo
{
    private const DOMINIOS = ['example.com', 'example.net', 'example.org'];

    private const TERMINACIONES = ['example', 'invalid', 'localhost', 'test'];

    public static function reservado(string $correo): bool
    {
        $dominio = rtrim(Str::lower(Str::afterLast($correo, '@')), '.');

        return array_any(self::DOMINIOS, fn (string $d): bool => $dominio === $d || str_ends_with($dominio, ".{$d}"))
            || in_array(Str::afterLast($dominio, '.'), self::TERMINACIONES, true);
    }

    public static function dePrueba(): bool
    {
        return config('mail.default') !== 'smtp'
            || config('mail.mailers.smtp.host') === config('vidadent.correo_de_prueba');
    }

    public static function sale(string $correo): bool
    {
        return self::dePrueba() || ! self::reservado($correo);
    }

    /**
     * Muestra solo el comienzo.
     */
    public static function tapado(string $correo): string
    {
        $nombre = Str::beforeLast($correo, '@');

        return Str::substr($nombre, 0, Str::length($nombre) > 3 ? 2 : 1).'•••••@'.Str::afterLast($correo, '@');
    }
}
