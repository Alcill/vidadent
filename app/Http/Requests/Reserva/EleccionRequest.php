<?php

namespace App\Http\Requests\Reserva;

use App\Models\Servicio;
use App\Support\Eleccion;
use App\Support\Fecha;
use Illuminate\Foundation\Http\FormRequest;

class EleccionRequest extends FormRequest
{
    private const PAGINAS = 100;

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [];
    }

    public function eleccion(): Eleccion
    {
        $servicio = $this->entero('servicio', PHP_INT_MAX);
        $servicio = $servicio === null ? null : Servicio::activos()->find($servicio);

        return $this->con($servicio ?? Servicio::sugerido(), $servicio !== null || $this->query('servicio') === null);
    }

    protected function con(?Servicio $servicio, bool $elegido): Eleccion
    {
        $dia = $elegido ? Fecha::valida($this->query('dia')) : null;

        return new Eleccion(
            servicio: $servicio,
            dia: $dia,
            hora: $dia === null ? null : $this->conForma('hora', '/^([01]\d|2[0-3]):[0-5]\d$/D'),
            paso: $this->conForma('paso', '/^horas$/D'),
            pagina: $this->entero('pagina', self::PAGINAS),
        );
    }

    private function entero(string $campo, int $maximo): ?int
    {
        $valor = filter_var($this->query($campo), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => $maximo]]);

        return $valor === false ? null : $valor;
    }

    private function conForma(string $campo, string $forma): ?string
    {
        $valor = $this->query($campo);

        return is_string($valor) && preg_match($forma, $valor) ? $valor : null;
    }
}
