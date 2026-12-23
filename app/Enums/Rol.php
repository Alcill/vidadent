<?php

namespace App\Enums;

enum Rol: string
{
    case Paciente = 'paciente';
    case Odontologo = 'odontologo';
    case Administrador = 'administrador';

    public function rutaInicio(): string
    {
        return match ($this) {
            self::Paciente => 'mis-citas',
            self::Odontologo => 'agenda',
            self::Administrador => 'sistema',
        };
    }

    public function minimoClave(): int
    {
        return $this === self::Paciente ? 8 : 12;
    }
}
