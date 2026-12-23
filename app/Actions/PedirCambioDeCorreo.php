<?php

namespace App\Actions;

use App\Enums\TipoEvento;
use App\Models\User;
use App\Notifications\AvisoDeCambioDeCorreo;
use App\Notifications\ConfirmarCorreoNuevo;
use App\Services\RegistroDeSeguridad;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class PedirCambioDeCorreo
{
    public const MINUTOS = 60;

    public function __construct(private RegistroDeSeguridad $registro) {}

    public function handle(User $user, string $correoNuevo): void
    {
        $codigo = Str::random(40);
        $vence = now()->addMinutes(self::MINUTOS);

        $user->forceFill(['correo_pendiente' => $correoNuevo])->save();
        Cache::put(self::clave($user), self::huella($codigo, $correoNuevo), $vence);

        $this->registro->anotar(TipoEvento::CambioCorreoPedido, $user, request()->ip());

        $enlace = URL::temporarySignedRoute('mi-cuenta.correo.confirmar', $vence, ['codigo' => $codigo]);

        Notification::route('mail', $correoNuevo)->notify(new ConfirmarCorreoNuevo($enlace));
        $user->notify(new AvisoDeCambioDeCorreo($correoNuevo));
    }

    public static function clave(User $user): string
    {
        return "correo-pendiente:{$user->id}";
    }

    public static function huella(string $codigo, string $correo): string
    {
        return hash('sha256', "{$codigo}|{$correo}");
    }
}
