<?php

namespace App\Http\Controllers\Reserva;

use App\Actions\CancelarCita;
use App\Exceptions\CancelacionRechazada;
use App\Http\Controllers\Controller;
use App\Http\Resources\CitaResource;
use App\Models\Cita;
use App\Services\AvisosDeCita;
use App\Services\Consultorio;
use Illuminate\Http\RedirectResponse;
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
            'cancelar' => URL::temporarySignedRoute('cita.cancelar', $cita->inicio, ['cita' => $cita->id]),
        ]);
    }

    public function cancelar(Cita $cita, CancelarCita $cancelar, AvisosDeCita $avisos): RedirectResponse
    {
        $destino = redirect()->to(AvisosDeCita::enlace($cita));

        try {
            $avisos->cancelada($cancelar->handle($cita, null));
        } catch (CancelacionRechazada $e) {
            return $destino->with('error', $e->getMessage());
        }

        return $destino->with('status', 'Cancelamos tu cita. La hora quedó libre.');
    }
}
