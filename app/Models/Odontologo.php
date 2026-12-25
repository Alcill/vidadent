<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $user_id
 * @property string $nombre
 * @property string|null $telefono
 * @property string|null $correo_avisos
 * @property string|null $correo_avisos_pendiente
 * @property bool $avisar_reservas
 * @property-read User $user
 */
#[Fillable(['nombre', 'telefono'])]
class Odontologo extends Model
{
    protected $table = 'odontologos';

    protected $attributes = ['avisar_reservas' => true];

    /**
     * Solo uno ya comprobado.
     */
    public function correoDeAvisos(): string
    {
        return $this->correo_avisos ?? $this->user->email;
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<Horario, $this> */
    public function horarios(): HasMany
    {
        return $this->hasMany(Horario::class);
    }

    /** @return HasMany<Bloqueo, $this> */
    public function bloqueos(): HasMany
    {
        return $this->hasMany(Bloqueo::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['avisar_reservas' => 'boolean'];
    }
}
