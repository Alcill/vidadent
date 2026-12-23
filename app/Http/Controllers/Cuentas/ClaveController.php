<?php

namespace App\Http\Controllers\Cuentas;

use App\Enums\TipoEvento;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cuentas\CambiarClaveRequest;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;

class ClaveController extends Controller
{
    public function update(CambiarClaveRequest $request, #[CurrentUser] User $user, RegistroDeSeguridad $registro): RedirectResponse
    {
        $habiaPendiente = $user->correo_pendiente !== null;
        $user->password = $request->string('password')->value();
        $user->cerrarSesiones();
        $registro->anotar(TipoEvento::ContrasenaCambiada, $user, $request->ip());
        $request->session()->put('sesiones_version', $user->sesiones_version);
        $request->session()->regenerate();

        return to_route('mi-cuenta')->with('status', $habiaPendiente
            ? 'Cambiaste tu contraseña. Cerramos tus otras sesiones y anulamos el cambio de correo pendiente.'
            : 'Cambiaste tu contraseña. Cerramos tus otras sesiones.');
    }

    public function enlace(Request $request, #[CurrentUser] User $user): RedirectResponse
    {
        abort_if($user->tieneClave(), 403);

        Password::sendResetLink(['email' => $user->email]);

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('login')->with('status', 'Te enviamos un enlace para crear tu contraseña. Ábrelo desde tu correo.');
    }
}
