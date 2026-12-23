<?php

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Actions\Fortify\VerificarCredenciales;
use App\Http\Controllers\Cuentas\GoogleController;
use App\Http\Responses\EnlaceDeClaveEnviado;
use App\Http\Responses\SesionCerrada;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Laravel\Fortify\Contracts\LogoutResponse;
use Laravel\Fortify\Contracts\SuccessfulPasswordResetLinkRequestResponse;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::authenticateUsing(fn (Request $request) => app(VerificarCredenciales::class)($request));

        $this->app->bind(FailedPasswordResetLinkRequestResponse::class, EnlaceDeClaveEnviado::class);
        $this->app->bind(SuccessfulPasswordResetLinkRequestResponse::class, EnlaceDeClaveEnviado::class);

        $this->app->bind(LogoutResponse::class, SesionCerrada::class);

        $this->configurarPantallas();
        $this->configurarLimites();
    }

    private function configurarPantallas(): void
    {
        Fortify::loginView(fn () => Inertia::render('ingresar', ['conGoogle' => GoogleController::disponible()]));
        Fortify::requestPasswordResetLinkView(fn () => Inertia::render('olvide-contrasena'));
        Fortify::resetPasswordView(function (Request $request) {
            $email = $request->string('email')->lower()->value();

            return Inertia::render('cambiar-contrasena', ['email' => $email, 'token' => $request->route('token')]);
        });
        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('verificar-correo', ['email' => $request->user()?->email]));
        Fortify::twoFactorChallengeView(fn () => Inertia::render('segundo-paso'));
        Fortify::confirmPasswordView(function (Request $request) {
            /** @var User $user */
            $user = $request->user();

            return $user->tieneClave()
                ? Inertia::render('confirmar-contrasena')
                : to_route('mi-cuenta')->with('error', 'Primero crea una contraseña.');
        });
    }

    private function configurarLimites(): void
    {
        $anotar = fn (Request $request) => app(RegistroDeSeguridad::class)
            ->anotarLimite((string) $request->route()?->getName(), $request->user(), $request->ip());

        $avisar = function (Request $request) use ($anotar): RedirectResponse {
            $anotar($request);

            return back()->withErrors(['email' => 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.']);
        };

        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)
                ->by(Str::transliterate($request->string('email')->lower()->value()).'|'.$request->ip())
                ->response($avisar),
            Limit::perMinute(30)->by('ip|'.$request->ip())->response($avisar),
        ]);

        RateLimiter::for('registro', fn (Request $request) => Limit::perMinute(10)
            ->by((string) $request->ip())
            ->response($avisar));

        RateLimiter::for('corregir-correo', fn (Request $request) => Limit::perMinute(5)
            ->by((string) $request->user()?->id)
            ->response($avisar));

        RateLimiter::for('google', fn (Request $request) => Limit::perMinute(10)
            ->by((string) $request->ip())
            ->response(function (Request $request) use ($anotar): RedirectResponse {
                $anotar($request);

                return to_route('login')->with('error', 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.');
            }));

        RateLimiter::for('two-factor', fn (Request $request) => Limit::perMinute(5)
            ->by((string) $request->session()->get('login.id')));

        RateLimiter::for('cuentas', fn (Request $request) => $request->routeIs('password.email', 'password.update')
            ? Limit::perMinute(5)->by($request->ip().'|'.$request->route()?->getName())->response($avisar)
            : Limit::none());
    }
}
