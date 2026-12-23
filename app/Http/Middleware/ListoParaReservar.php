<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ListoParaReservar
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

        if (! $user->esPaciente()) {
            return redirect()->route('inicio', status: 303);
        }

        $falta = match (true) {
            ! $user->hasVerifiedEmail() => 'verification.notice',
            $user->titular === null => 'completar-datos',
            default => null,
        };

        if ($falta === null) {
            return $next($request);
        }

        redirect()->setIntendedUrl(route('reservar', $request->query()));

        return redirect()->route($falta, status: 303);
    }
}
