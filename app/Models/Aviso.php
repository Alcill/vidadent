<?php

namespace App\Models;

use App\Casts\MomentoUtc;
use App\Enums\EstadoAviso;
use App\Enums\TipoAviso;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $odontologo_id
 * @property int|null $cita_id
 * @property int|null $pedido_por
 * @property TipoAviso $tipo
 * @property string $canal
 * @property EstadoAviso $estado
 * @property int $intentos
 * @property string|null $error
 * @property string $clave
 * @property CarbonImmutable|null $enviado_en
 * @property CarbonImmutable $creado_en
 * @property-read Odontologo $odontologo
 * @property-read Cita|null $cita
 */
class Aviso extends Model
{
    public $timestamps = false;

    protected $table = 'avisos';

    protected $attributes = ['canal' => 'correo', 'estado' => 'pendiente', 'intentos' => 0];

    /** @return BelongsTo<Odontologo, $this> */
    public function odontologo(): BelongsTo
    {
        return $this->belongsTo(Odontologo::class);
    }

    /** @return BelongsTo<Cita, $this> */
    public function cita(): BelongsTo
    {
        return $this->belongsTo(Cita::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tipo' => TipoAviso::class,
            'estado' => EstadoAviso::class,
            'intentos' => 'integer',
            'enviado_en' => MomentoUtc::class,
            'creado_en' => MomentoUtc::class,
        ];
    }
}
