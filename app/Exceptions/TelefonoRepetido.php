<?php

namespace App\Exceptions;

use App\Models\Paciente;
use Illuminate\Database\Eloquent\Collection;
use RuntimeException;

class TelefonoRepetido extends RuntimeException
{
    /**
     * @param  Collection<int, Paciente>  $fichas
     */
    public function __construct(public readonly Collection $fichas)
    {
        parent::__construct('Ese teléfono ya tiene una ficha.');
    }
}
