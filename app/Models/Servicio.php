<?php

namespace App\Models;

use Database\Factories\ServicioFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $nombre
 * @property int $duracion_minutos
 * @property string|null $precio
 * @property bool $activo
 */
#[Fillable(['nombre', 'duracion_minutos', 'precio'])]
class Servicio extends Model
{
    /** @use HasFactory<ServicioFactory> */
    use HasFactory;

    protected $table = 'servicios';

    protected $attributes = ['activo' => true];

    /** @param  Builder<Servicio>  $consulta */
    #[Scope]
    protected function activos(Builder $consulta): void
    {
        $consulta->where('activo', true)->orderBy('duracion_minutos')->orderBy('nombre');
    }

    /**
     * El que se marca solo al agendar.
     */
    public static function sugerido(): ?self
    {
        $activos = self::query()->activos()->get();

        return $activos->first(fn (self $servicio): bool => $servicio->esConsulta()) ?? $activos->first();
    }

    public function esConsulta(): bool
    {
        return Str::startsWith(Str::lower($this->nombre), 'consulta');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'duracion_minutos' => 'integer',
            'precio' => 'decimal:2',
            'activo' => 'boolean',
        ];
    }
}
