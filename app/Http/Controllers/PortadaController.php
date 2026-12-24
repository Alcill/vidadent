<?php

namespace App\Http\Controllers;

use App\Services\AsistenteDeReserva;
use App\Services\Consultorio;
use App\Services\Marca;
use Inertia\Inertia;
use Inertia\Response;

class PortadaController extends Controller
{
    public function __invoke(Consultorio $consultorio, AsistenteDeReserva $asistente, Marca $marca): Response
    {
        $odontologo = $consultorio->odontologo();
        $semana = $odontologo === null ? [] : $consultorio->semana($odontologo);

        return Inertia::render('portada', [
            'capas' => $marca->capas(),
            'horario' => $consultorio->resumen($semana),
            'servicios' => $odontologo === null ? [] : $asistente->servicios(),
            'whatsapp' => $consultorio->contacto()['whatsapp'],
        ]);
    }
}
