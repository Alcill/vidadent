<?php

namespace App\Http\Controllers;

use App\Services\AsistenteDeReserva;
use App\Services\Consultorio;
use Inertia\Inertia;
use Inertia\Response;

class PortadaController extends Controller
{
    public function __invoke(Consultorio $consultorio, AsistenteDeReserva $asistente): Response
    {
        $odontologo = $consultorio->odontologo();
        $semana = $odontologo === null ? [] : $consultorio->semana($odontologo);

        return Inertia::render('portada', [
            'semana' => $semana,
            'resumen' => $consultorio->resumen($semana),
            'servicios' => $odontologo === null ? [] : $asistente->servicios(),
            'contacto' => $consultorio->contacto(),
        ]);
    }
}
