<?php

namespace App\Models;

use App\Casts\MomentoUtc;
use App\Enums\TipoEvento;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property TipoEvento $tipo
 * @property int|null $user_id
 * @property string|null $ip
 * @property CarbonImmutable $creado_en
 */
class EventoSeguridad extends Model
{
    public $timestamps = false;

    protected $table = 'eventos_seguridad';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['tipo' => TipoEvento::class, 'creado_en' => MomentoUtc::class];
    }
}
