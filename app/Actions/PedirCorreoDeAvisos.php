<?php

namespace App\Actions;

use App\Enums\TipoEvento;
use App\Exceptions\CambioDeCorreoRechazado;
use App\Models\Odontologo;
use App\Notifications\CambioDeCorreoDeAvisos;
use App\Notifications\ConfirmarCorreoDeAvisos;
use App\Services\RegistroDeSeguridad;
use App\Support\DestinoDeCorreo;
use App\Support\FalloDeCorreo;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

class PedirCorreoDeAvisos
{
    public const MINUTOS = 60;

    public function __construct(private RegistroDeSeguridad $registro) {}

    /**
     * Devuelve si falta confirmar.
     */
    public function handle(Odontologo $odontologo, string $correo): bool
    {
        if ($correo === $odontologo->user->email) {
            $odontologo->forceFill(['correo_avisos' => null, 'correo_avisos_pendiente' => null])->save();
            $this->registro->anotar(TipoEvento::CorreoAvisosConfirmado, $odontologo->user, request()->ip());

            return false;
        }

        if (! DestinoDeCorreo::sale($correo)) {
            throw new CambioDeCorreoRechazado('Ese correo es de ejemplo y no recibe nada.');
        }

        $codigo = Str::random(40);
        $vence = now()->addMinutes(self::MINUTOS);
        $enlace = URL::temporarySignedRoute('mi-cuenta.avisos.confirmar', $vence, ['codigo' => $codigo]);

        $odontologo->forceFill(['correo_avisos_pendiente' => $correo])->save();
        Cache::put(self::clave($odontologo), PedirCambioDeCorreo::huella($codigo, $correo), $vence);
        $this->registro->anotar(TipoEvento::CorreoAvisosPedido, $odontologo->user, request()->ip());

        try {
            Notification::route('mail', $correo)->notify(new ConfirmarCorreoDeAvisos($enlace));
            $odontologo->user->notify(new CambioDeCorreoDeAvisos($correo));
        } catch (Throwable $e) {
            report($e);
            $odontologo->forceFill(['correo_avisos_pendiente' => null])->save();

            throw new CambioDeCorreoRechazado('No salió el enlace. '.FalloDeCorreo::explicar($e));
        }

        return true;
    }

    public static function clave(Odontologo $odontologo): string
    {
        return "correo-avisos-pendiente:{$odontologo->id}";
    }
}
