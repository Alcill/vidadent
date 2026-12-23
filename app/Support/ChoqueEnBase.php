<?php

namespace App\Support;

use Illuminate\Database\QueryException;

class ChoqueEnBase
{
    private const CRUCE = '23P01';

    private const BLOQUEO_MUTUO = '40P01';

    public static function es(QueryException $e): bool
    {
        return in_array($e->getCode(), [self::CRUCE, self::BLOQUEO_MUTUO], true);
    }
}
