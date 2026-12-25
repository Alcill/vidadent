<?php

namespace App\Enums;

enum EstadoAviso: string
{
    case Pendiente = 'pendiente';
    case Enviado = 'enviado';
    case Fallido = 'fallido';
}
