<?php

namespace App\Exceptions;

use App\Models\Cita;
use Illuminate\Database\Eloquent\Collection;
use RuntimeException;

class ChoqueConCitas extends RuntimeException
{
    /**
     * @param  Collection<int, Cita>  $citas
     */
    public function __construct(public readonly Collection $citas)
    {
        parent::__construct('Hay citas reservadas que chocan con ese cambio.');
    }
}
