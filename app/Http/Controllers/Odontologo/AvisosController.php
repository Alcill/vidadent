<?php

namespace App\Http\Controllers\Odontologo;

use App\Actions\ConfirmarCorreoDeAvisos;
use App\Actions\PedirCorreoDeAvisos;
use App\Exceptions\CambioDeCorreoRechazado;
use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\CorreoDeAvisosRequest;
use App\Models\Odontologo;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class AvisosController extends Controller
{
    public function pedir(CorreoDeAvisosRequest $request, PedirCorreoDeAvisos $pedir): RedirectResponse
    {
        $odontologo = $request->odontologo();
        $correo = $request->string('correo_avisos')->value();

        if ($correo === $odontologo->correoDeAvisos()) {
            return to_route('mi-cuenta');
        }

        try {
            $falta = $pedir->handle($odontologo, $correo);
        } catch (CambioDeCorreoRechazado $e) {
            return back()->withErrors(['correo_avisos' => $e->getMessage()]);
        }

        return to_route('mi-cuenta')->with('status', $falta
            ? 'Falta confirmar el correo de tus avisos.'
            : 'Tus avisos llegan al correo de tu cuenta.');
    }

    public function confirmar(Request $request, #[CurrentUser] User $user, string $codigo, ConfirmarCorreoDeAvisos $confirmar): RedirectResponse
    {
        if (! $request->hasValidSignature()) {
            return to_route('mi-cuenta')->with('error', 'Ese enlace ya no sirve. Pide el cambio otra vez desde Mi cuenta.');
        }

        try {
            $confirmar->handle($this->odontologo($user), $codigo);
        } catch (CambioDeCorreoRechazado $e) {
            return to_route('mi-cuenta')->with('error', $e->getMessage());
        }

        return to_route('mi-cuenta')->with('status', 'Tus avisos ya llegan al correo nuevo.');
    }

    public function cancelar(#[CurrentUser] User $user): RedirectResponse
    {
        $this->odontologo($user)->forceFill(['correo_avisos_pendiente' => null])->save();

        return to_route('mi-cuenta')->with('status', 'Cancelaste el cambio de correo.');
    }

    public function reservas(Request $request, #[CurrentUser] User $user): RedirectResponse
    {
        $request->validate(['reservas' => ['required', 'boolean']]);
        $this->odontologo($user)->forceFill(['avisar_reservas' => $request->boolean('reservas')])->save();

        return to_route('mi-cuenta');
    }

    private function odontologo(User $user): Odontologo
    {
        return $user->odontologo ?? abort(403);
    }
}
