<?php

namespace App\Support;

use App\Models\Cita;
use Illuminate\Support\Str;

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

    public static function recordatorio(Cita $cita): string
    {
        $nombre = Str::before(trim($cita->paciente->nombre), ' ');

        return self::hacia($cita, "Hola, {$nombre}. Te recordamos tu cita de hoy a las ".Fecha::hora($cita->inicio).' en el consultorio '.config()->string('app.name').'.');
    }

    /**
     * Va al celular del propio paciente.
     */
    public static function paraGuardar(Cita $cita, string $enlace): string
    {
        return self::hacia($cita, 'Mi cita en '.config()->string('app.name').', '.self::cuando($cita).", {$cita->servicio->nombre}. Para verla o cancelarla, {$enlace}");
    }

    private static function cuando(Cita $cita): string
    {
        return Fecha::diaCorto($cita->inicio).', a las '.Fecha::hora($cita->inicio);
    }

    private static function enlace(Cita $cita, string $mensaje): string
    {
        return self::hacia($cita, "Hola, {$cita->paciente->nombre}. Del consultorio Vidadent, {$mensaje}");
    }

    private static function hacia(Cita $cita, string $texto): string
    {
        return 'https://wa.me/'.ltrim($cita->paciente->telefono, '+').'?text='.rawurlencode($texto);
    }
}
