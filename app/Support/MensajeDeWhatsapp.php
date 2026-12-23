<?php

namespace App\Support;

use App\Models\Cita;

class MensajeDeWhatsapp
{
    public static function deLaCita(Cita $cita): string
    {
        return self::enlace($cita, 'te escribo por tu cita del '.self::cuando($cita).'.');
    }

    public static function movida(Cita $cita): string
    {
        return self::enlace($cita, 'cambiamos tu cita. Ahora es el '.self::cuando($cita).'. Si no puedes, avísanos.');
    }

    public static function cancelada(Cita $cita): string
    {
        return self::enlace($cita, 'cancelamos tu cita del '.self::cuando($cita).'. Escríbenos si quieres otra hora.');
    }

    private static function cuando(Cita $cita): string
    {
        return Fecha::diaCorto($cita->inicio).', a las '.Fecha::hora($cita->inicio);
    }

    private static function enlace(Cita $cita, string $mensaje): string
    {
        $numero = ltrim($cita->paciente->telefono, '+');

        return "https://wa.me/{$numero}?text=".rawurlencode("Hola, {$cita->paciente->nombre}. Del consultorio Vidadent, {$mensaje}");
    }
}
