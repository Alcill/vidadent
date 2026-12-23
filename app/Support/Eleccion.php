<?php

namespace App\Support;

use App\Models\Servicio;
use Carbon\CarbonImmutable;

final readonly class Eleccion
{
    public function __construct(
        public ?Servicio $servicio,
        public ?string $dia,
        public ?string $hora,
        public ?string $mes = null,
        public ?string $paso = null,
    ) {}

    public function completa(): bool
    {
        return $this->servicio !== null && $this->dia !== null && $this->hora !== null;
    }

    public function inicio(): CarbonImmutable
    {
        return Fecha::dia((string) $this->dia)->setTimeFromTimeString((string) $this->hora);
    }

    /**
     * @return array<string, string|int>
     */
    public function parametros(string ...$sin): array
    {
        return array_diff_key(array_filter([
            'servicio' => $this->servicio?->id,
            'dia' => $this->dia,
            'hora' => $this->hora,
        ]), array_flip($sin));
    }
}
