<?php

namespace App\Http\Middleware;

use App\Models\Cita;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\Response;

class EnlaceDeCita
{
    /**
     * Vale hasta la hora actual de la cita, aunque el enlace traiga otra.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Cita $cita */
        $cita = $request->route('cita');

        if (! URL::hasCorrectSignature($request) || $cita->inicio < now()) {
            throw new InvalidSignatureException;
        }

        return $next($request);
    }
}
