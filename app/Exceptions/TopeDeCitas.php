<?php

namespace App\Exceptions;

class TopeDeCitas extends ReservaRechazada
{
    public function __construct(int $tope, bool $conCuenta)
    {
        parent::__construct($conCuenta
            ? "Ya tienes {$tope} citas pendientes. Cancela una para agendar otra."
            : "Ese celular ya tiene {$tope} citas. Escríbenos por WhatsApp.");
    }
}
