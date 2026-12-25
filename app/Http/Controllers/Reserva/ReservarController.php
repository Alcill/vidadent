<?php

namespace App\Http\Controllers\Reserva;

use App\Actions\ReservarCita;
use App\Actions\ReservarSinCuenta;
use App\Exceptions\ReservaRechazada;
use App\Exceptions\TopeDeCitas;
use App\Http\Controllers\Controller;
use App\Http\Requests\Reserva\DatosRequest;
use App\Http\Requests\Reserva\EleccionRequest;
use App\Http\Resources\CitaResource;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Services\AsistenteDeReserva;
use App\Services\AvisosDeCita;
use App\Services\AvisosDelOdontologo;
use App\Services\Consultorio;
use App\Support\Eleccion;
use App\Support\MensajeDeWhatsapp;
use App\Support\ReservaEnCurso;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ReservarController extends Controller
{
    public function __construct(private ReservaEnCurso $enCurso) {}

    public function show(EleccionRequest $request, AsistenteDeReserva $asistente): Response
    {
        $eleccion = $request->eleccion();
        $pagina = $asistente->paraPaciente($eleccion, $request->user(), $this->enCurso);

        if ($pagina['paso'] === 'datos') {
            redirect()->setIntendedUrl(route('reservar', $eleccion->parametros()));
        }

        Inertia::encryptHistory(config()->boolean('vidadent.cifrar_historial'));

        return Inertia::render('reservar', $pagina);
    }

    public function confirmar(DatosRequest $request, Consultorio $consultorio, AvisosDeCita $avisos, AvisosDelOdontologo $alOdontologo): RedirectResponse
    {
        $eleccion = $request->eleccion();
        $odontologo = $consultorio->odontologo();

        if ($odontologo === null || ! $eleccion->completa()) {
            return to_route('reservar', $eleccion->parametros());
        }

        if ($this->enCurso->yaReservo($eleccion)) {
            return to_route('reservar.lista');
        }

        if ($request->user() === null) {
            $this->enCurso->guardar($request->string('nombre')->value(), $request->string('celular')->value());
        }

        try {
            $cita = $this->crear($request, $eleccion, $odontologo);
        } catch (TopeDeCitas $e) {
            return to_route('reservar', $eleccion->parametros())->withErrors(['tope' => $e->getMessage()]);
        } catch (ReservaRechazada $e) {
            return to_route('reservar', $eleccion->parametros('hora'))->with('error', $e->getMessage());
        }

        $alOdontologo->reservada($cita);
        $avisos->confirmada($cita);
        $this->enCurso->terminar($cita);

        return to_route('reservar.lista');
    }

    public function lista(): Response|RedirectResponse
    {
        $cita = $this->enCurso->lista();

        if ($cita === null) {
            return to_route('reservar');
        }

        Inertia::encryptHistory(config()->boolean('vidadent.cifrar_historial'));

        return Inertia::render('reserva-lista', [
            'cita' => CitaResource::desde($cita),
            'enlace' => AvisosDeCita::enlace($cita),
            'whatsapp' => MensajeDeWhatsapp::paraGuardar($cita, AvisosDeCita::enlace($cita)),
        ]);
    }

    private function crear(DatosRequest $request, Eleccion $eleccion, Odontologo $odontologo): Cita
    {
        $user = $request->user();

        return $user === null
            ? app(ReservarSinCuenta::class)->handle($request->datos(), $odontologo, $eleccion->servicio, $eleccion->inicio())
            : app(ReservarCita::class)->handle($user->titular, $odontologo, $eleccion->servicio, $eleccion->inicio(), $user);
    }
}
