<?php

namespace App\Http\Controllers\Cuentas;

use App\Actions\RegistrarPaciente;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cuentas\RegistroRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class RegistroController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('registro', ['conGoogle' => GoogleController::disponible()]);
    }

    public function store(RegistroRequest $request, RegistrarPaciente $registrar): RedirectResponse
    {
        $user = $registrar->handle(
            nombre: $request->string('nombre')->value(),
            email: $request->string('email')->value(),
            telefono: $request->telefono(),
            password: $request->string('password')->value(),
            aceptaMensajes: $request->boolean('acepta_mensajes'),
        );

        Auth::login($user);
        $request->session()->regenerate();

        return to_route('verification.notice');
    }
}
