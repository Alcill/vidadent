<?php

namespace App\Http\Controllers\Odontologo;

use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\AgendaRequest;
use App\Http\Resources\CitaAbiertaResource;
use App\Services\Agenda;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AgendaController extends Controller
{
    public function __construct(private Agenda $agenda)
    {
        Inertia::encryptHistory(config()->boolean('vidadent.cifrar_historial'));
    }

    public function dia(AgendaRequest $request): Response
    {
        $odontologo = $request->odontologo();
        $cita = $request->cita() ?? $this->agenda->elegida($odontologo, $request->dia());

        if ($cita !== null) {
            Gate::authorize('gestionar', $cita);
        }

        return Inertia::render('agenda', [
            'ahora' => fn () => $this->agenda->ahora(),
            'cerrados' => fn () => $this->agenda->cerrados($odontologo),
            'proximas' => fn () => $this->agenda->proximas($odontologo),
            'dia' => fn () => $this->agenda->dia($odontologo, $request->dia()),
            'porResolver' => fn () => $this->agenda->porResolver($odontologo),
            'sinMarcar' => fn () => $this->agenda->sinMarcar($odontologo),
            'cita' => $cita === null ? null : CitaAbiertaResource::desde($cita),
            'avisar' => session('avisar'),
        ]);
    }

    public function semana(AgendaRequest $request): Response
    {
        $odontologo = $request->odontologo();

        return Inertia::render('agenda-semana', [
            'ahora' => fn () => $this->agenda->ahora(),
            'cerrados' => fn () => $this->agenda->cerrados($odontologo),
            'proximas' => fn () => $this->agenda->proximas($odontologo),
            'fecha' => $request->dia()->toDateString(),
            'dias' => fn () => $this->agenda->semana($odontologo, $request->dia()),
        ]);
    }
}
