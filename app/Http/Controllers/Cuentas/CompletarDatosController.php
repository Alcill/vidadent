<?php

namespace App\Http\Controllers\Cuentas;

use App\Actions\CrearTitular;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cuentas\DatosPacienteRequest;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CompletarDatosController extends Controller
{
    public function create(#[CurrentUser] User $user): Response|RedirectResponse
    {
        return $user->titular !== null
            ? to_route('inicio')
            : Inertia::render('completar-datos', ['nombre' => $user->name]);
    }

    public function store(DatosPacienteRequest $request, #[CurrentUser] User $user, CrearTitular $crear): RedirectResponse
    {
        if ($user->titular === null) {
            $crear->handle(
                $user,
                $request->string('nombre')->value(),
                $request->telefono(),
                $request->boolean('acepta_mensajes'),
            );
        }

        return redirect()->intended(route('inicio'));
    }
}
