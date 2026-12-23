<?php

namespace App\Models;

use App\Casts\MomentoUtc;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $cita_id
 * @property string $accion
 * @property array<string, mixed>|null $antes
 * @property array<string, mixed>|null $despues
 * @property int|null $user_id
 * @property CarbonImmutable $creado_en
 */
class HistorialCita extends Model
{
    public $timestamps = false;

    protected $table = 'historial_citas';

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['antes' => 'array', 'despues' => 'array', 'creado_en' => MomentoUtc::class];
    }
}
