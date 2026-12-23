<?php

namespace App\Models;

use App\Casts\MomentoUtc;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $odontologo_id
 * @property CarbonImmutable $inicio
 * @property CarbonImmutable $fin
 * @property string|null $motivo
 */
#[Fillable(['inicio', 'fin', 'motivo'])]
class Bloqueo extends Model
{
    protected $table = 'bloqueos';

    /** @return BelongsTo<Odontologo, $this> */
    public function odontologo(): BelongsTo
    {
        return $this->belongsTo(Odontologo::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['inicio' => MomentoUtc::class, 'fin' => MomentoUtc::class];
    }
}
