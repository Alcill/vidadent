<?php

namespace App\Http\Controllers\Odontologo;

use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\MoverRequest;
use App\Http\Requests\Reserva\EleccionRequest;
use App\Http\Resources\CitaResource;
use App\Models\User;
use App\Services\AsistenteDeReserva;
use Illuminate\Container\Attributes\CurrentUser;
use Inertia\Inertia;
use Inertia\Response;

class AgendarController extends Controller
{
    public function __construct(private AsistenteDeReserva $asistente)
    {
        Inertia::encryptHistory(config()->boolean('vidadent.cifrar_historial'));
    }

    public function anotar(EleccionRequest $request, #[CurrentUser] User $user): Response
    {
        return Inertia::render('agendar', [
            ...$this->asistente->paraAnotar($request->eleccion(), $user->odontologo ?? abort(403)),
            'repetidas' => session('repetidas'),
        ]);
    }

    public function mover(MoverRequest $request): Response
    {
        $cita = $request->cita();

        return Inertia::render('agendar', [
            ...$this->asistente->paraMover($request->eleccion(), $cita),
            'cita' => CitaResource::desde($cita),
        ]);
    }
}
