<?php

namespace App\Http\Controllers\Reserva;

use App\Actions\CancelarCita;
use App\Enums\Rol;
use App\Exceptions\CancelacionRechazada;
use App\Http\Controllers\Controller;
use App\Http\Resources\CitaResource;
use App\Models\Cita;
use App\Services\AvisosDeCita;
use App\Services\AvisosDelOdontologo;
use App\Services\Consultorio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;

class CitaPorEnlaceController extends Controller
{
    public function show(Cita $cita, Consultorio $consultorio): Response
    {
        return Inertia::render('cita', [
            'cita' => CitaResource::desde($cita),
            'telefono' => $consultorio->contacto()['telefono'],
            'cancelar' => URL::signedRoute('cita.cancelar', ['cita' => $cita->id]),
        ]);
    }

    public function cancelar(Request $request, Cita $cita, CancelarCita $cancelar, AvisosDeCita $avisos, AvisosDelOdontologo $alOdontologo): RedirectResponse
    {
        $destino = redirect()->to(AvisosDeCita::enlace($cita));

        try {
            $cita = $cancelar->handle($cita, null);
        } catch (CancelacionRechazada $e) {
            return $destino->with('error', $e->getMessage());
        }

        if ($request->user()?->rol !== Rol::Odontologo) {
            $alOdontologo->cancelada($cita);
        }

        $avisos->cancelada($cita);

        return $destino->with('status', 'Cita cancelada.');
    }
}
