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

    public function color(): string
    {
        return match ($this->estado) {
            EstadoDia::Libre => $this->porcentajeOcupado < 50 ? 'libre' : 'pocas',
            EstadoDia::Completo => 'lleno',
            EstadoDia::Cerrado => 'cerrado',
            EstadoDia::FueraDeRango => 'fuera',
        };
    }

    public function sin(CarbonImmutable $inicio): self
    {
        $inicios = array_values(array_filter($this->inicios, fn (CarbonImmutable $otro): bool => ! $otro->equalTo($inicio)));
        $estado = $this->estado === EstadoDia::Libre && $inicios === [] ? EstadoDia::Completo : $this->estado;

        return new self($this->fecha, $estado, $inicios, $this->porcentajeOcupado);
    }
}
