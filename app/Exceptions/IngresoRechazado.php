<?php

namespace App\Exceptions;

use App\Models\User;
use RuntimeException;

class IngresoRechazado extends RuntimeException
{
    public function __construct(string $mensaje, public readonly ?User $user = null)
    {
        parent::__construct($mensaje);
    }
}
