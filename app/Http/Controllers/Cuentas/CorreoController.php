<?php

namespace App\Http\Controllers\Cuentas;

use App\Actions\ConfirmarCorreo;
use App\Actions\CorregirCorreo;
use App\Exceptions\CambioDeCorreoRechazado;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cuentas\CorregirCorreoRequest;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CorreoController extends Controller
{
    public function confirmar(Request $request, #[CurrentUser] User $user, string $codigo, ConfirmarCorreo $confirmar): RedirectResponse
    {
        if (! $request->hasValidSignature()) {
            return to_route('mi-cuenta')->with('error', 'Ese enlace ya no sirve. Pide el cambio otra vez desde Mi cuenta.');
        }

        try {
            $confirmar->handle($user, $codigo);
        } catch (CambioDeCorreoRechazado $e) {
            return to_route('mi-cuenta')->with('error', $e->getMessage());
        }

        return to_route('mi-cuenta')->with('status', 'Confirmaste tu correo nuevo. Úsalo la próxima vez que ingreses.');
    }

    public function cancelar(#[CurrentUser] User $user): RedirectResponse
    {
        $user->forceFill(['correo_pendiente' => null])->save();

        return to_route('mi-cuenta')->with('status', 'Cancelaste el cambio de correo.');
    }

    public function corregir(CorregirCorreoRequest $request, #[CurrentUser] User $user, CorregirCorreo $corregir): RedirectResponse
    {
        try {
            $corregir->handle($user, $request->string('email')->value());
        } catch (CambioDeCorreoRechazado $e) {
            return back()->withErrors(['email' => $e->getMessage()]);
        }

        return to_route('verification.notice')->with('status', 'Corregimos tu correo y enviamos un enlace nuevo.');
    }
}
