<?php

namespace App\Http\Requests\Reserva;

use App\Models\Servicio;
use App\Support\Eleccion;
use App\Support\Fecha;
use Illuminate\Foundation\Http\FormRequest;

class EleccionRequest extends FormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [];
    }

    public function eleccion(): Eleccion
    {
        $servicio = filter_var($this->query('servicio'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => PHP_INT_MAX]]);
        $servicio = $servicio === false ? null : Servicio::activos()->find($servicio);
        $dia = $servicio === null ? null : Fecha::valida($this->query('dia'));

        return new Eleccion(
            servicio: $servicio,
            dia: $dia,
            hora: $dia === null ? null : $this->conForma('hora', '/^([01]\d|2[0-3]):[0-5]\d$/D'),
            mes: $this->conForma('mes', '/^20\d\d-(0[1-9]|1[0-2])$/D'),
            paso: $this->conForma('paso', '/^(datos|codigo)$/D'),
        );
    }

    private function conForma(string $campo, string $forma): ?string
    {
        $valor = $this->query($campo);

        return is_string($valor) && preg_match($forma, $valor) ? $valor : null;
    }
}
