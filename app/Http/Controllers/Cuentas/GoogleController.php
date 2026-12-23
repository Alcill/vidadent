<?php

namespace App\Http\Controllers\Cuentas;

use App\Actions\IngresarConGoogle;
use App\Enums\TipoEvento;
use App\Exceptions\IngresoRechazado;
use App\Http\Controllers\Controller;
use App\Services\RegistroDeSeguridad;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as UsuarioGoogle;
use Symfony\Component\HttpFoundation\RedirectResponse as Redireccion;

class GoogleController extends Controller
{
    public static function disponible(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'))
            && filled(config('services.google.redirect'));
    }

    public function redirigir(): Redireccion
    {
        abort_unless(self::disponible(), 404);

        return $this->google()->redirect();
    }

    public function retorno(Request $request, IngresarConGoogle $ingresar, RegistroDeSeguridad $registro): RedirectResponse
    {
        abort_unless(self::disponible(), 404);

        if ($request->has('error') || ! $request->has('code')) {
            return to_route('login');
        }

        try {
            /** @var UsuarioGoogle $google */
            $google = $this->google()->user();

            $user = $ingresar->handle(
                googleId: (string) $google->getId(),
                email: (string) $google->getEmail(),
                correoVerificado: ($google->getRaw()['email_verified'] ?? false) === true,
                nombre: $google->getName(),
            );
        } catch (IngresoRechazado $e) {
            $registro->anotar(TipoEvento::IngresoFallido, $e->user, $request->ip());

            return to_route('login')->with('error', $e->getMessage());
        } catch (InvalidStateException|GuzzleException) {
            return to_route('login')->with('error', 'No pudimos completar el ingreso con Google. Inténtalo otra vez.');
        }

        if ($user->hasEnabledTwoFactorAuthentication()) {
            $request->session()->put(['login.id' => $user->id, 'login.remember' => false]);

            return to_route('two-factor.login');
        }

        Auth::login($user);
        $request->session()->regenerate();

        if ($user->wasChanged('email_verified_at')) {
            return to_route('mi-cuenta')->with('status', 'Uniste tu cuenta con Google. Revisa que tu nombre y tu teléfono sean correctos.');
        }

        return redirect()->intended(route('inicio'));
    }

    private function google(): GoogleProvider
    {
        /** @var GoogleProvider $proveedor */
        $proveedor = Socialite::driver('google');

        return $proveedor->setScopes(['openid', 'email', 'profile']);
    }
}
