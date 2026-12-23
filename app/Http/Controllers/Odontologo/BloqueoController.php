<?php

namespace App\Http\Controllers\Odontologo;

use App\Actions\CrearBloqueo;
use App\Exceptions\ChoqueConCitas;
use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\BloqueoRequest;
use App\Http\Resources\ChoqueResource;
use App\Models\Bloqueo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class BloqueoController extends Controller
{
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
            return to_route('horarios')->with('choque', ChoqueResource::desde($e));
        }

        return to_route('horarios')->with('status', 'Creamos el bloqueo.');
    }

    public function destroy(Bloqueo $bloqueo): RedirectResponse
    {
        Gate::authorize('delete', $bloqueo);

        $bloqueo->delete();

        return to_route('horarios')->with('status', 'Quitamos el bloqueo. Esas horas vuelven a estar libres.');
    }
}
