<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $odontologo_id
 * @property int $dia
 * @property string $desde
 * @property string $hasta
 */
#[Fillable(['dia', 'desde', 'hasta'])]
class Horario extends Model
{
    protected $table = 'horarios';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['dia' => 'integer'];
    }
}
