<?php

namespace App\Http\Middleware;

use App\Services\Marca;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    private const AVISOS = [
        'verification-link-sent' => 'Te enviamos un enlace nuevo a tu correo.',
        'two-factor-authentication-enabled' => null,
        'two-factor-authentication-confirmed' => 'La verificación en dos pasos quedó activa.',
        'two-factor-authentication-disabled' => 'La verificación en dos pasos quedó desactivada.',
        'recovery-codes-generated' => 'Tus códigos anteriores ya no sirven. Guarda estos.',
    ];

    protected $rootView = 'app';

    public function __construct(private Marca $marca) {}

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $estado = $request->session()->get('status');

        return [
            ...parent::share($request),
            'usuario' => $user ? ['nombre' => $user->name, 'rol' => $user->rol->value] : null,
            'logo' => $this->marca->logo(),
            'aviso' => array_key_exists($estado, self::AVISOS) ? self::AVISOS[$estado] : $estado,
            'error' => $request->session()->get('error'),
        ];
    }
}
