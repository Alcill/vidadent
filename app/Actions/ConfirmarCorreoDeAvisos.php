<?php

namespace App\Actions;

use App\Enums\TipoEvento;
use App\Exceptions\CambioDeCorreoRechazado;
use App\Models\Odontologo;
use App\Services\RegistroDeSeguridad;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ConfirmarCorreoDeAvisos
{
    public function __construct(private RegistroDeSeguridad $registro) {}

    public function handle(Odontologo $odontologo, string $codigo): void
    {
        DB::transaction(function () use ($odontologo, $codigo): void {
            $ficha = Odontologo::whereKey($odontologo->id)->lockForUpdate()->firstOrFail();
            $pendiente = (string) $ficha->correo_avisos_pendiente;
            $huella = (string) Cache::get(PedirCorreoDeAvisos::clave($ficha));

            if ($pendiente === '' || ! hash_equals($huella, PedirCambioDeCorreo::huella($codigo, $pendiente))) {
                throw new CambioDeCorreoRechazado('Ese enlace ya no sirve. Pide el cambio otra vez desde Mi cuenta.');
            }

            $ficha->forceFill(['correo_avisos' => $pendiente, 'correo_avisos_pendiente' => null])->save();
        });

        Cache::forget(PedirCorreoDeAvisos::clave($odontologo));
        $this->registro->anotar(TipoEvento::CorreoAvisosConfirmado, $odontologo->user, request()->ip());
    }
}
