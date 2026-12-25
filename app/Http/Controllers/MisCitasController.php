<?php

namespace App\Http\Controllers;

use App\Actions\CancelarCita;
use App\Enums\EstadoCita;
use App\Exceptions\CancelacionRechazada;
use App\Http\Resources\CitaResource;
use App\Models\Cita;
use App\Models\User;
use App\Services\AvisosDeCita;
use App\Services\AvisosDelOdontologo;
use App\Services\Consultorio;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class MisCitasController extends Controller
{
    private const ANTERIORES = 50;

    public function index(#[CurrentUser] User $user, Consultorio $consultorio): Response
    {
        $proximas = $this->citas($user)->pendientes()->orderBy('inicio')->get();
        $anteriores = $this->citas($user)
            ->where(fn (Builder $c) => $c->where('estado', '<>', EstadoCita::Reservada)->orWhere('inicio', '<=', now()))
            ->orderByDesc('inicio')
            ->limit(self::ANTERIORES)
            ->get();

        return Inertia::render('mis-citas', [
            'proximas' => $proximas->map(CitaResource::desde(...)),
            'anteriores' => $anteriores->map(CitaResource::desde(...)),
            'telefono' => $consultorio->contacto()['telefono'],
            'tope' => config()->integer('vidadent.citas_pendientes'),
        ]);
    }

    public function cancelar(int $cita, #[CurrentUser] User $user, CancelarCita $cancelar, AvisosDeCita $avisos, AvisosDelOdontologo $alOdontologo): RedirectResponse
    {
        $cita = $this->citas($user)->findOrFail($cita);

        try {
            $cita = $cancelar->handle($cita, $user);
        } catch (CancelacionRechazada $e) {
            return to_route('mis-citas')->with('error', $e->getMessage());
        }

        $alOdontologo->cancelada($cita);
        $avisos->cancelada($cita);

        return to_route('mis-citas')->with('status', 'Cita cancelada.');
    }

    /**
     * @return Builder<Cita>
     */
    private function citas(User $user): Builder
    {
        return Cita::with(['servicio', 'paciente'])->whereRelation('paciente', 'user_id', $user->id);
    }
}
