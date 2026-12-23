<?php

namespace App\Providers;

use App\Enums\TipoEvento;
use App\Services\RegistroDeSeguridad;
use App\Support\ReservaEnCurso;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Date::use(CarbonImmutable::class);

        $this->limitarCodigos();

        RateLimiter::for('buscar-pacientes', fn (Request $request) => Limit::perMinute(60)->by((string) $request->user()?->id));

        DB::prohibitDestructiveCommands(app()->isProduction());
    }

    private function limitarCodigos(): void
    {
        $avisar = function (Request $request): RedirectResponse {
            app(RegistroDeSeguridad::class)->anotarLimite(
                'codigo-de-reserva',
                $request->user(),
                $request->ip(),
                TipoEvento::LimiteCodigos,
            );

            $campo = $request->routeIs('reservar.datos') ? 'correo' : 'codigo';

            return back()->withErrors([$campo => 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.']);
        };

        RateLimiter::for('pedir-codigo', fn (Request $request) => Limit::perHour(30)
            ->by('ip|'.$request->ip())
            ->response($avisar));

        RateLimiter::for('probar-codigo', function (Request $request) use ($avisar): array {
            $limites = [Limit::perMinute(15)->by('ip|'.$request->ip())->response($avisar)];
            $correo = app(ReservaEnCurso::class)->datos()?->correo;

            if ($correo !== null) {
                $limites[] = Limit::perHour(30)->by("correo|{$correo}")->response($avisar);
            }

            return $limites;
        });
    }
}
