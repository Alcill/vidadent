<?php

namespace App\Exceptions;

class TopeDeCitas extends PersonaRechazada
{
    public function __construct(int $tope)
    {
        parent::__construct("Ya tienes {$tope} citas pendientes. Cancela una para reservar otra.");
    }
}
