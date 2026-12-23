<?php

namespace App\Support;

use App\Enums\EstadoCita;
use App\Models\HistorialCita;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class HistorialEnFrases
{
    /**
     * @param  Collection<int, HistorialCita>  $historial
     * @return list<array{id: int, frase: string, cuando: string}>
     */
    public static function de(Collection $historial): array
    {
        return array_values($historial->map(fn (HistorialCita $paso): array => [
            'id' => $paso->id,
            'frase' => self::frase($paso),
            'cuando' => Str::ucfirst(Fecha::diaCorto($paso->creado_en)).', '.Fecha::hora($paso->creado_en),
        ])->all());
    }

    private static function frase(HistorialCita $paso): string
    {
        $delPaciente = $paso->user === null || $paso->user->esPaciente();
        $quien = $delPaciente ? 'el paciente' : 'el odontólogo';

        return match ($paso->accion) {
            'reservada' => $delPaciente
                ? 'La reservó el paciente, '.($paso->user === null ? 'sin cuenta' : 'con su cuenta')
                : 'La anotó el odontólogo',
            'movida' => "La movió {$quien}, de ".self::momento($paso->antes).' a '.self::momento($paso->despues),
            'cancelada' => "La canceló {$quien}",
            EstadoCita::Atendida->value => 'El odontólogo la marcó como atendida',
            EstadoCita::NoAsistio->value => 'El odontólogo marcó que no asistió',
            default => Str::ucfirst($paso->accion),
        };
    }

    /**
     * @param  array<string, mixed>|null  $datos
     */
    private static function momento(?array $datos): string
    {
        $inicio = $datos['inicio'] ?? null;

        if (! is_string($inicio)) {
            return 'otra hora';
        }

        $momento = CarbonImmutable::parse($inicio);

        return Fecha::local($momento)->settings(['locale' => 'es'])->isoFormat('dddd D').' '.Fecha::hora($momento);
    }
}
