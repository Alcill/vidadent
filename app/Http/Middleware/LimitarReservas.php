<?php

namespace App\Http\Middleware;

use App\Services\LimiteDeReservas;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LimitarReservas
{
    public function __construct(private LimiteDeReservas $limite) {}

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() !== null) {
            return $next($request);
        }

        $ip = (string) $request->ip();

        if (! $this->limite->apartar($ip)) {
            return back()->withErrors(['limite' => 'No podemos agendar más desde esta conexión por ahora.']);
        }

        $respuesta = $next($request);

        if ($respuesta->headers->get('Location') !== route('reservar.lista')) {
            $this->limite->fallo($ip);
        }

        return $respuesta;
    }
}
