<?php

namespace App\Http\Controllers\Odontologo;

use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\AgendaRequest;
use App\Http\Resources\CitaAbiertaResource;
use App\Services\Agenda;
use App\Services\AsistenteDeReserva;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AgendaController extends Controller
{
    public function __construct(private Agenda $agenda)
    {
        Inertia::encryptHistory();
    }

    public function dia(AgendaRequest $request, AsistenteDeReserva $asistente): Response
    {
        $odontologo = $request->odontologo();
        $cita = $request->cita();

        if ($cita !== null) {
            Gate::authorize('gestionar', $cita);
        }

        return Inertia::render('agenda', [
            'ahora' => fn () => $this->agenda->ahora(),
            'proximas' => fn () => $this->agenda->proximas($odontologo),
            'dia' => fn () => $this->agenda->dia($odontologo, $request->dia()),
            'porResolver' => fn () => $this->agenda->porResolver($odontologo),
            'sinMarcar' => fn () => $this->agenda->sinMarcar($odontologo),
            'cita' => $cita === null ? null : CitaAbiertaResource::desde($cita),
            'servicios' => fn () => $asistente->servicios(),
            'avisar' => session('avisar'),
            'repetidas' => session('repetidas'),
        ]);
    }

    public function semana(AgendaRequest $request): Response
    {
        $odontologo = $request->odontologo();

        return Inertia::render('agenda-semana', [
            'ahora' => fn () => $this->agenda->ahora(),
            'proximas' => fn () => $this->agenda->proximas($odontologo),
            'fecha' => $request->dia()->toDateString(),
            'dias' => fn () => $this->agenda->semana($odontologo, $request->dia()),
        ]);
    }
}
