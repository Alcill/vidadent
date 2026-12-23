<?php

namespace App\Enums;

enum EstadoDia: string
{
    case Libre = 'libre';
    case Completo = 'completo';
    case Cerrado = 'cerrado';
    case FueraDeRango = 'fuera_de_rango';
}
