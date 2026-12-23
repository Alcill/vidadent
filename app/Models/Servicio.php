<?php

namespace App\Models;

use Database\Factories\ServicioFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
