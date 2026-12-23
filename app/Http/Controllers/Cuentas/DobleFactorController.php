<?php

namespace App\Http\Controllers\Cuentas;

use App\Enums\Rol;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Fortify;

class DobleFactorController extends Controller
{
    private const MUESTRAN_CODIGOS = [
        Fortify::TWO_FACTOR_AUTHENTICATION_CONFIRMED,
        Fortify::RECOVERY_CODES_GENERATED,
    ];

    public function __invoke(Request $request, #[CurrentUser] User $user): Response
    {
        $activo = $user->hasEnabledTwoFactorAuthentication();
        $secreto = $user->two_factor_secret;
        $muestraCodigos = $activo && in_array($request->session()->get('status'), self::MUESTRAN_CODIGOS, true);

        return Inertia::render('doble-factor', [
            'soloDobleFactor' => $user->rol === Rol::Administrador && ! $activo,
            'activo' => $activo,
            'obligatorio' => $user->rol === Rol::Administrador,
            'configuracion' => $secreto !== null && ! $activo ? [
                'qr' => 'data:image/svg+xml;base64,'.base64_encode($user->twoFactorQrCodeSvg()),
                'clave' => Fortify::currentEncrypter()->decrypt($secreto),
            ] : null,
            'codigos' => $muestraCodigos ? $user->recoveryCodes() : [],
        ]);
    }
}
