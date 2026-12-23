<?php

namespace App\Exceptions;

class HoraOcupada extends ReservaRechazada
{
    public function __construct()
    {
        parent::__construct('Esa hora se acaba de ocupar. Elige otra.');
    }
}
