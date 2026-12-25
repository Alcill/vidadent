<?php

namespace App\Support;

use Illuminate\Support\Str;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Throwable;

class FalloDeCorreo
{
    /**
     * Sin claves, direcciones ni datos.
     */
    public static function explicar(Throwable $e): string
    {
        if (! $e instanceof TransportExceptionInterface) {
            return 'No se pudo armar el correo.';
        }

        $texto = Str::lower($e->getMessage());
        $dice = fn (string ...$partes): bool => Str::contains($texto, $partes);

        return match (true) {
            in_array($e->getCode(), [530, 534, 535], true) || $dice('authenticat') => 'El servidor de correo rechazó el usuario o la clave.',
            $dice('temporary failure in name resolution', 'network is unreachable', 'no route to host') => 'No hay conexión a internet.',
            $dice('name or service not known', 'no address associated') => 'No existe ese servidor de correo. Revisa MAIL_HOST.',
            $dice('connection refused', 'ssl operation', 'ssl routines', 'starttls', 'tls required', 'enable crypto') => 'El servidor de correo no es el correcto. Revisa MAIL_HOST y MAIL_PORT.',
            $dice('timed out', 'could not be established', 'closed unexpectedly') => 'El servidor de correo no respondió. Revisa la conexión a internet.',
            $e->getCode() >= 500 => 'El servidor de correo rechazó el envío.',
            default => 'El servidor de correo no pudo enviarlo ahora.',
        };
    }
}
