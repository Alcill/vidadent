<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CuentaVigente
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            return $next($request);
        }

        if ($user->estaSuspendida()) {
            return $this->sacar($request, 'Tu cuenta está suspendida. Comunícate con el consultorio.');
        }

        if ($request->session()->get('sesiones_version') !== $user->sesiones_version) {
            return $this->sacar($request, 'Tu sesión se cerró. Vuelve a ingresar.');
        }

        return $next($request);
    }

    private function sacar(Request $request, string $motivo): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return $request->expectsJson()
            ? response()->json(['message' => $motivo], 401)
            : redirect()->route('login', status: 303)->with('error', $motivo);
    }
}
