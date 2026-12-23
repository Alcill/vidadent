<?php

namespace App\Http\Controllers\Odontologo;

use App\Actions\GuardarHorario;
use App\Exceptions\ChoqueConCitas;
use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\HorarioRequest;
use App\Http\Resources\ChoqueResource;
use App\Models\Bloqueo;
use App\Models\Horario;
use App\Models\User;
use App\Support\Fecha;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class HorarioController extends Controller
{
    public function edit(#[CurrentUser] User $user): Response
    {
        $odontologo = $user->odontologo ?? abort(403);
        Gate::authorize('gestionarHorario', $odontologo);

        return Inertia::render('horarios', [
            'tramos' => $odontologo->horarios()->orderBy('dia')->orderBy('desde')->get()->map(fn (Horario $horario): array => [
                'dia' => $horario->dia,
                'desde' => substr($horario->desde, 0, 5),
                'hasta' => substr($horario->hasta, 0, 5),
            ]),
            'bloqueos' => $odontologo->bloqueos()->where('fin', '>', now())->orderBy('inicio')->get()->map(fn (Bloqueo $bloqueo): array => [
                'id' => $bloqueo->id,
                'cuando' => Fecha::rango($bloqueo->inicio, $bloqueo->fin),
                'motivo' => $bloqueo->motivo,
            ]),
            'hoy' => Fecha::hoy()->toDateString(),
            'choque' => session('choque'),
        ]);
    }

    public function update(HorarioRequest $request, GuardarHorario $guardar): RedirectResponse
    {
        try {
            $guardar->handle($request->odontologo(), $request->tramos(), $request->confirmadas());
        } catch (ChoqueConCitas $e) {
            return to_route('horarios')->with('choque', ChoqueResource::desde($e));
        }

        return to_route('horarios')->with('status', 'Guardamos tu horario.');
    }
}
