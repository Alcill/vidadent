<?php

use App\Http\Middleware\CuentaVigente;
use App\Http\Middleware\EnlaceDeCita;
use App\Http\Middleware\ExigirDatosCompletos;
use App\Http\Middleware\ExigirDobleFactor;
use App\Http\Middleware\ExigirRol;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\LimitarReservas;
use App\Http\Middleware\ListoParaReservar;
use App\Services\RegistroDeSeguridad;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->redirectUsersTo('/inicio');

        $middleware->alias([
            'rol' => ExigirRol::class,
            'doble-factor' => ExigirDobleFactor::class,
            'datos-completos' => ExigirDatosCompletos::class,
            'enlace-de-cita' => EnlaceDeCita::class,
            'limite-de-reservas' => LimitarReservas::class,
            'listo-para-reservar' => ListoParaReservar::class,
        ]);

        $middleware->web(append: [
            CuentaVigente::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->respond(function (Response $response, Throwable $e, Request $request): Response {
            $estado = $response->getStatusCode();

            if ($e instanceof ThrottleRequestsException) {
                app(RegistroDeSeguridad::class)->anotarLimite((string) $request->route()?->getName(), $request->user(), $request->ip());
            }

            if ($estado === 419) {
                return back()->with('error', 'La página caducó. Inténtalo otra vez.');
            }

            $conPagina = in_array($estado, [403, 404, 429, 503], true)
                || ($estado === 500 && ! config('app.debug'));

            if (! $conPagina || $request->expectsJson()) {
                return $response;
            }

            return Inertia::render('error', ['estado' => $estado])
                ->toResponse($request)
                ->setStatusCode($estado);
        });
    })->create();
