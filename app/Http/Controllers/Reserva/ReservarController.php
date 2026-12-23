<?php

namespace App\Http\Controllers\Reserva;

use App\Actions\ReservarCita;
use App\Actions\ReservarSinCuenta;
use App\Exceptions\CodigoRechazado;
use App\Exceptions\PersonaRechazada;
use App\Exceptions\ReservaRechazada;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Cuentas\GoogleController;
use App\Http\Requests\Reserva\CodigoRequest;
use App\Http\Requests\Reserva\DatosRequest;
use App\Http\Requests\Reserva\EleccionRequest;
use App\Http\Resources\CitaResource;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\User;
use App\Services\AsistenteDeReserva;
use App\Services\AvisosDeCita;
use App\Services\CodigoDeReserva;
use App\Services\Consultorio;
use App\Support\Eleccion;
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
        $pagina = $asistente->pagina($eleccion, $request->user(), $this->enCurso);

        if ($pagina['paso'] === 'datos') {
            redirect()->setIntendedUrl(route('reservar', $eleccion->parametros()));
        }

        Inertia::encryptHistory(in_array($pagina['paso'], ['datos', 'codigo', 'confirmar'], true));

        return Inertia::render('reservar', [...$pagina, 'conGoogle' => GoogleController::disponible()]);
    }

    public function datos(DatosRequest $request, CodigoDeReserva $codigo): RedirectResponse
    {
        abort_if($request->user() !== null, 403);

        $datos = $request->datos();
        $this->enCurso->guardar($datos);
        $destino = to_route('reservar', [...$request->eleccion()->parametros(), 'paso' => 'codigo']);

        if ($this->enCurso->comprobado() || $codigo->pendiente($this->enCurso->token(), $datos->correo)) {
            return $destino;
        }

        return $this->enviarCodigo($codigo, $destino);
    }

    public function reenviar(EleccionRequest $request, CodigoDeReserva $codigo): RedirectResponse
    {
        $destino = to_route('reservar', [...$request->eleccion()->parametros(), 'paso' => 'codigo']);

        return $this->enviarCodigo($codigo, $destino)->with('status', 'Te enviamos otro código. El anterior ya no sirve.');
    }

    public function comprobar(CodigoRequest $request, CodigoDeReserva $codigo): RedirectResponse
    {
        $datos = $this->enCurso->datos();
        $eleccion = $request->eleccion();

        if ($datos === null) {
            return to_route('reservar', $eleccion->parametros());
        }

        try {
            $codigo->comprobar($this->enCurso->token(), $datos->correo, $request->codigo());
        } catch (CodigoRechazado $e) {
            return back()->withErrors(['codigo' => $e->getMessage()]);
        }

        $this->enCurso->marcarComprobado($datos->correo);

        return $this->reservar($eleccion, $request->user());
    }

    public function confirmar(EleccionRequest $request): RedirectResponse
    {
        return $this->reservar($request->eleccion(), $request->user());
    }

    public function lista(Consultorio $consultorio): Response|RedirectResponse
    {
        $lista = $this->enCurso->lista();

        if ($lista === null) {
            return to_route('reservar');
        }

        [$cita, $datos] = $lista;
        $tieneCuenta = $cita->paciente->user_id !== null;

        Inertia::encryptHistory();

        return Inertia::render('reserva-lista', [
            'cita' => CitaResource::desde($cita),
            'enlace' => AvisosDeCita::enlace($cita),
            'whatsapp' => $consultorio->whatsappDe($cita),
            'contacto' => $consultorio->contacto(),
            'tieneCuenta' => $tieneCuenta,
            'datos' => $tieneCuenta || $datos === null || User::where('email', $datos->correo)->exists() ? null : $datos,
        ]);
    }

    private function enviarCodigo(CodigoDeReserva $codigo, RedirectResponse $destino): RedirectResponse
    {
        $datos = $this->enCurso->datos();

        if ($datos === null) {
            return to_route('reservar');
        }

        try {
            $codigo->enviar($this->enCurso->token(), $datos->correo);
        } catch (CodigoRechazado $e) {
            return $destino->withErrors(['codigo' => $e->getMessage()]);
        }

        return $destino;
    }

    private function reservar(Eleccion $eleccion, ?User $user): RedirectResponse
    {
        $odontologo = app(Consultorio::class)->odontologo();

        if ($odontologo === null || ! $eleccion->completa() || ($user === null && ! $this->enCurso->comprobado())) {
            return to_route('reservar', $eleccion->parametros());
        }

        try {
            $cita = $this->crear($eleccion, $odontologo, $user);
        } catch (PersonaRechazada $e) {
            return to_route('reservar', $eleccion->parametros())->with('error', $e->getMessage());
        } catch (ReservaRechazada $e) {
            return to_route('reservar', $eleccion->parametros('hora'))->with('error', $e->getMessage());
        }

        app(AvisosDeCita::class)->confirmada($cita);
        $this->enCurso->terminar($cita);

        return to_route('reservar.lista');
    }

    private function crear(Eleccion $eleccion, Odontologo $odontologo, ?User $user): Cita
    {
        if ($user === null) {
            return app(ReservarSinCuenta::class)->handle($this->enCurso->datos(), $odontologo, $eleccion->servicio, $eleccion->inicio());
        }

        return app(ReservarCita::class)->handle($user->titular, $odontologo, $eleccion->servicio, $eleccion->inicio(), $user);
    }
}
