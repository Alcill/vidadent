<?php

namespace App\Enums;

enum TipoAviso: string
{
    case Lista = 'lista';
    case ListaReenviada = 'lista_reenviada';
    case Reserva = 'reserva';
    case Cancelacion = 'cancelacion';
}
