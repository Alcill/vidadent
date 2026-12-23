<?php

namespace App\Http\Controllers\Odontologo;

use App\Actions\AnotarCita;
use App\Actions\CancelarCita;
use App\Actions\MarcarAsistencia;
use App\Actions\MoverCita;
use App\Enums\EstadoCita;
use App\Exceptions\CancelacionRechazada;
use App\Exceptions\MarcaRechazada;
use App\Exceptions\ReservaRechazada;
use App\Exceptions\TelefonoRepetido;
use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\AnotarRequest;
use App\Http\Requests\Odontologo\HoraRequest;
use App\Http\Requests\Odontologo\MarcaRequest;
use App\Http\Resources\FichaResource;
use App\Models\Cita;
use App\Models\User;
use App\Services\AvisosDeCita;
use App\Support\Fecha;
use App\Support\MensajeDeWhatsapp;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;

class CitaController extends Controller
{
    public function store(AnotarRequest $request, #[CurrentUser] User $user, AnotarCita $anotar): RedirectResponse
    {
        $paciente = $request->paciente();

        try {
            $cita = $paciente !== null
                ? $anotar->conFicha($paciente, $request->odontologo(), $request->servicio(), $request->inicio(), $user)
                : $anotar->conFichaNueva(
                    $request->string('nombre')->value(),
                    $request->telefono(),
                    $request->boolean('aunque_se_repita'),
                    $request->odontologo(),
                    $request->servicio(),
                    $request->inicio(),
                    $user,
                );
        } catch (TelefonoRepetido $e) {
            return back()->with('repetidas', array_values($e->fichas->map(FichaResource::desde(...))->all()));
        } catch (ReservaRechazada $e) {
            return back()->withErrors(['hora' => $e->getMessage()]);
        }

        return $this->alDia($cita)->with('status', 'Anotamos la cita, '.Fecha::diaCorto($cita->inicio).' a las '.Fecha::hora($cita->inicio).'.');
    }

    public function mover(int $cita, HoraRequest $request, #[CurrentUser] User $user, MoverCita $mover, AvisosDeCita $avisos): RedirectResponse
    {
        $cita = $this->buscar($cita, $user);
        $antes = $cita->inicio;

        try {
            $cita = $mover->handle($cita, $request->inicio(), $user);
        } catch (ReservaRechazada $e) {
            return back()->withErrors(['hora' => $e->getMessage()]);
        }

        return $this->alDia($cita, abierta: true)->with('avisar', [
            'cambio' => 'movida',
            'correo' => $avisos->movida($cita, $antes),
            'tieneCorreo' => $cita->paciente->correoComprobado() !== null,
            'whatsapp' => MensajeDeWhatsapp::movida($cita),
        ]);
    }

    public function cancelar(int $cita, #[CurrentUser] User $user, CancelarCita $cancelar, AvisosDeCita $avisos): RedirectResponse
    {
        $cita = $this->buscar($cita, $user);

        try {
            $cita = $cancelar->handle($cita, $user);
        } catch (CancelacionRechazada $e) {
            return back()->withErrors(['cancelar' => $e->getMessage()]);
        }

        return $this->alDia($cita, abierta: true)->with('avisar', [
            'cambio' => 'cancelada',
            'correo' => $avisos->cancelada($cita),
            'tieneCorreo' => $cita->paciente->correoComprobado() !== null,
            'whatsapp' => MensajeDeWhatsapp::cancelada($cita),
        ]);
    }

    public function marcar(int $cita, MarcaRequest $request, #[CurrentUser] User $user, MarcarAsistencia $marcar): RedirectResponse
    {
        try {
            $marcar->handle($this->buscar($cita, $user), $request->enum('estado', EstadoCita::class), $user);
        } catch (MarcaRechazada $e) {
            return back()->withErrors(['marcar' => $e->getMessage()]);
        }

        return back();
    }

    private function buscar(int $cita, User $user): Cita
    {
        return Cita::whereBelongsTo($user->odontologo ?? abort(403))->findOrFail($cita);
    }

    private function alDia(Cita $cita, bool $abierta = false): RedirectResponse
    {
        return to_route('agenda', [
            'dia' => Fecha::local($cita->inicio)->toDateString(),
            ...($abierta ? ['cita' => $cita->id] : []),
        ]);
    }
}
