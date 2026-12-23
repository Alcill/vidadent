<?php

namespace App\Enums;

enum EstadoCita: string
{
    case Reservada = 'reservada';
    case Atendida = 'atendida';
    case Cancelada = 'cancelada';
    case NoAsistio = 'no_asistio';
}
