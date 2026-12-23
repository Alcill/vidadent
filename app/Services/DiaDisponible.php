<?php

namespace App\Services;

use App\Enums\EstadoDia;
use Carbon\CarbonImmutable;

final readonly class DiaDisponible
{
    /**
     * @param  list<CarbonImmutable>  $inicios
     */
    public function __construct(
        public string $fecha,
        public EstadoDia $estado,
        public array $inicios = [],
        public int $porcentajeOcupado = 0,
    ) {}
}
