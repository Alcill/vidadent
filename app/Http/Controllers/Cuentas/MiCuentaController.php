<?php

namespace App\Http\Controllers\Cuentas;

use App\Actions\ActualizarCuenta;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cuentas\MiCuentaRequest;
use App\Models\User;
use App\Rules\Telefono;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class MiCuentaController extends Controller
{
    public function edit(#[CurrentUser] User $user): Response
    {
        $odontologo = $user->odontologo;

        return Inertia::render('mi-cuenta', [
            'cuenta' => [
                'nombre' => $user->name,
                'email' => $user->email,
                'correoPendiente' => $user->correo_pendiente,
                'telefono' => $user->titular?->telefono,
                'aceptaMensajes' => $user->titular?->acepta_mensajes_en !== null,
            ],
            'avisos' => $odontologo === null ? null : [
                'correo' => $odontologo->correoDeAvisos(),
                'pendiente' => $odontologo->correo_avisos_pendiente,
                'reservas' => $odontologo->avisar_reservas,
            ],
            'tieneClave' => $user->tieneClave(),
            'dobleFactor' => $user->hasEnabledTwoFactorAuthentication(),
            'minimoClave' => $user->rol->minimoClave(),
        ]);
    }

    public function update(MiCuentaRequest $request, ActualizarCuenta $actualizar): RedirectResponse
    {
        $cambiaCorreo = $actualizar->handle(
            $request->cuenta(),
            $request->string('nombre')->value(),
            $request->string('email')->value(),
            Telefono::normalizar($request->input('telefono')),
            $request->boolean('acepta_mensajes'),
        );

        return to_route('mi-cuenta')->with('status', $cambiaCorreo
            ? 'Guardamos tus datos. Falta confirmar tu correo nuevo.'
            : 'Guardamos tus datos.');
    }
}
