<?php

namespace App\Http\Controllers\Odontologo;

use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\ServicioRequest;
use App\Models\Servicio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Response as SinContenido;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ServicioController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('viewAny', Servicio::class);

        return Inertia::render('servicios', [
            'servicios' => Servicio::orderByDesc('activo')->orderBy('nombre')->get(['id', 'nombre', 'duracion_minutos', 'precio', 'activo']),
        ]);
    }

    public function store(ServicioRequest $request): RedirectResponse
    {
        Servicio::create($request->validated());

        return to_route('servicios')->with('status', 'Creamos el servicio.');
    }

    public function update(ServicioRequest $request, Servicio $servicio): RedirectResponse|SinContenido
    {
        $servicio->update($request->validated());

        if ($request->expectsJson()) {
            return response()->noContent();
        }

        return to_route('servicios')->with('status', 'Guardamos el servicio.');
    }

    public function activar(Servicio $servicio): RedirectResponse
    {
        return $this->cambiarEstado($servicio, true, 'El servicio vuelve a ofrecerse.');
    }

    public function desactivar(Servicio $servicio): RedirectResponse
    {
        return $this->cambiarEstado($servicio, false, 'El servicio ya no se ofrece. Las citas reservadas siguen en pie.');
    }

    private function cambiarEstado(Servicio $servicio, bool $activo, string $aviso): RedirectResponse
    {
        Gate::authorize('update', $servicio);

        $servicio->forceFill(['activo' => $activo])->save();

        return to_route('servicios')->with('status', $aviso);
    }
}
