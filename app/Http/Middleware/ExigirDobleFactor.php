<?php

namespace App\Http\Middleware;

use App\Enums\Rol;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ExigirDobleFactor
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->rol === Rol::Administrador && ! $user->hasEnabledTwoFactorAuthentication()) {
            return redirect()->route('doble-factor');
        }

        return $next($request);
    }
}
