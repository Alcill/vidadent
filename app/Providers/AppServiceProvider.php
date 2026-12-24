<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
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

        RateLimiter::for('buscar-pacientes', fn (Request $request) => Limit::perMinute(60)->by((string) $request->user()?->id));

        RateLimiter::for('reservar-con-cuenta', fn (Request $request) => $request->user() === null
            ? Limit::none()
            : Limit::perMinute(20)->by((string) $request->user()->id));

        DB::prohibitDestructiveCommands(app()->isProduction());
    }
}
