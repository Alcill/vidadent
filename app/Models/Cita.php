<?php

namespace App\Models;

use App\Casts\MomentoUtc;
use App\Enums\EstadoCita;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Database\Factories\CitaFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $paciente_id
 * @property int $odontologo_id
 * @property int $servicio_id
 * @property CarbonImmutable $inicio
 * @property CarbonImmutable $fin
 * @property EstadoCita $estado
 * @property int|null $creada_por
 * @property-read Paciente $paciente
 * @property-read Odontologo $odontologo
 * @property-read Servicio $servicio
 * @property-read User|null $creador
 */
class Cita extends Model
{
    /** @use HasFactory<CitaFactory> */
    use HasFactory;

    protected $table = 'citas';

    /** @param  Builder<Cita>  $consulta */
    #[Scope]
    protected function pendientes(Builder $consulta): void
    {
        $consulta->where('estado', EstadoCita::Reservada)->where('inicio', '>', now());
    }

    /** @param  Builder<Cita>  $consulta */
    #[Scope]
    protected function ocupada(Builder $consulta, int $odontologo, CarbonInterface $inicio, CarbonInterface $fin): void
    {
        $consulta->where('odontologo_id', $odontologo)
            ->where('estado', '<>', EstadoCita::Cancelada)
            ->where('inicio', '<', $fin)
            ->where('fin', '>', $inicio);
    }

    /** @param  Builder<Cita>  $consulta */
    #[Scope]
    protected function conDetalle(Builder $consulta): void
    {
        $consulta->with(['paciente', 'servicio', 'creador', 'historial' => fn ($h) => $h->with('user')->orderBy('id')]);
    }

    public function porEmpezar(): bool
    {
        return $this->estado === EstadoCita::Reservada && $this->inicio > now();
    }

    public function minutos(): int
    {
        return (int) $this->inicio->diffInMinutes($this->fin);
    }

    public function sePuedeCancelar(): bool
    {
        return $this->estado === EstadoCita::Reservada
            && $this->inicio >= now()->addHours(config()->integer('vidadent.horas_para_cancelar'));
    }

    /** @return BelongsTo<Paciente, $this> */
    public function paciente(): BelongsTo
    {
        return $this->belongsTo(Paciente::class);
    }

    /** @return BelongsTo<Odontologo, $this> */
    public function odontologo(): BelongsTo
    {
        return $this->belongsTo(Odontologo::class);
    }

    /** @return BelongsTo<Servicio, $this> */
    public function servicio(): BelongsTo
    {
        return $this->belongsTo(Servicio::class);
    }

    /** @return BelongsTo<User, $this> */
    public function creador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creada_por');
    }

    /** @return HasMany<HistorialCita, $this> */
    public function historial(): HasMany
    {
        return $this->hasMany(HistorialCita::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'inicio' => MomentoUtc::class,
            'fin' => MomentoUtc::class,
            'estado' => EstadoCita::class,
        ];
    }
}
