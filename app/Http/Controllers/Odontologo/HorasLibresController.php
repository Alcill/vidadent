<?php

namespace App\Http\Controllers\Odontologo;

use App\Enums\ModoReserva;
use App\Http\Controllers\Controller;
use App\Http\Requests\Odontologo\AgendaRequest;
use App\Models\Cita;
use App\Models\Servicio;
use App\Services\DiaDisponible;
use App\Services\Disponibilidad;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class HorasLibresController extends Controller
{
    private const DIAS = 14;

    public function __construct(private Disponibilidad $disponibilidad) {}

    public function paraAnotar(AgendaRequest $request): JsonResponse
    {
        $request->validate(['servicio' => ['required', 'integer']]);
        [$desde, $hasta] = $this->rango($request);

        return $this->responder($this->disponibilidad->calcular(
            $request->odontologo(),
            Servicio::activos()->whereKey($request->integer('servicio'))->firstOrFail(),
            $desde,
            $hasta,
            ModoReserva::Odontologo,
        ));
    }

    public function paraMover(int $cita, AgendaRequest $request): JsonResponse
    {
        $cita = Cita::whereBelongsTo($request->odontologo())->findOrFail($cita);
        Gate::authorize('gestionar', $cita);

        return $this->responder($this->disponibilidad->paraMover($cita, ...$this->rango($request)), $cita->inicio);
    }

    /**
     * @return array{string, string}
     */
    private function rango(AgendaRequest $request): array
    {
        $desde = $request->dia()->max(Fecha::hoy());

        return [$desde->toDateString(), $desde->addDays(self::DIAS - 1)->toDateString()];
    }

    /**
     * @param  list<DiaDisponible>  $dias
     */
    private function responder(array $dias, ?CarbonImmutable $sin = null): JsonResponse
    {
        return response()->json(['dias' => array_map(fn (DiaDisponible $dia): array => [
            'fecha' => $dia->fecha,
            'estado' => $dia->estado->value,
            'horas' => array_values(array_map(
                Fecha::minuto(...),
                array_filter($dia->inicios, fn (CarbonImmutable $inicio): bool => $sin === null || ! $inicio->equalTo($sin)),
            )),
        ], $dias)]);
    }
}
