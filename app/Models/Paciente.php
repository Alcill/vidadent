<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Database\Factories\PacienteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $user_id
 * @property bool $es_titular
 * @property string $nombre
 * @property string $telefono
 * @property string|null $correo
 * @property CarbonInterface|null $acepta_mensajes_en
 * @property-read User|null $user
 */
#[Fillable(['nombre', 'telefono'])]
class Paciente extends Model
{
    /** @use HasFactory<PacienteFactory> */
    use HasFactory;

    protected $table = 'pacientes';

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Fichas de la misma persona.
     *
     * @return Builder<Paciente>
     */
    public function deLaMismaPersona(): Builder
    {
        return match (true) {
            $this->user_id !== null => self::where('user_id', $this->user_id),
            $this->correo !== null => self::whereNull('user_id')->where('correo', $this->correo),
            default => self::whereKey($this->id),
        };
    }

    public function correoComprobado(): ?string
    {
        $cuenta = $this->user;

        return $cuenta === null
            ? $this->correo
            : ($cuenta->hasVerifiedEmail() ? $cuenta->email : null);
    }

    public function aceptarMensajes(bool $acepta): static
    {
        $this->acepta_mensajes_en = $acepta ? ($this->acepta_mensajes_en ?? now()) : null;

        return $this;
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'es_titular' => 'boolean',
            'acepta_mensajes_en' => 'datetime',
        ];
    }
}
