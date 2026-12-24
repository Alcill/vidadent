<?php

namespace App\Http\Controllers\Odontologo;

use App\Actions\CrearBloqueo;
use App\Exceptions\ChoqueConCitas;
use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\BloqueoRequest;
use App\Http\Resources\ChoqueResource;
use App\Models\Bloqueo;
use App\Models\User;
use App\Services\Agenda;
use App\Support\Fecha;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BloqueoController extends Controller
{
    public function index(#[CurrentUser] User $user, Agenda $agenda): Response
    {
        $odontologo = $user->odontologo ?? abort(403);
        Gate::authorize('gestionarHorario', $odontologo);

        return Inertia::render('bloqueos', [
            'bloqueos' => $odontologo->bloqueos()->where('fin', '>', now())->orderBy('inicio')->get()->map(fn (Bloqueo $bloqueo): array => [
                'id' => $bloqueo->id,
                'cuando' => Fecha::rango($bloqueo->inicio, $bloqueo->fin),
                'motivo' => $bloqueo->motivo,
            ]),
            'hoy' => Fecha::hoy()->toDateString(),
            'cerrados' => $agenda->cerrados($odontologo),
            'choque' => session('choque'),
        ]);
    }

    public function store(BloqueoRequest $request, CrearBloqueo $crear): RedirectResponse
    {
        try {
            $crear->handle(
                $request->odontologo(),
                $request->inicio(),
                $request->fin(),
                $request->string('motivo')->trim()->value() ?: null,
                $request->confirmadas(),
            );
        } catch (ChoqueConCitas $e) {
            return to_route('bloqueos')->with('choque', ChoqueResource::desde($e));
        }

        return to_route('bloqueos')->with('status', 'Bloqueo creado.');
    }

    public function destroy(Bloqueo $bloqueo): RedirectResponse
    {
        Gate::authorize('delete', $bloqueo);

        $bloqueo->delete();

        return to_route('bloqueos')->with('status', 'Bloqueo quitado.');
    }
}
