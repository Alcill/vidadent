<?php

namespace Database\Factories;

use App\Enums\EstadoCita;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Support\Fecha;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Cita>
 */
class CitaFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'paciente_id' => Paciente::factory(),
            'servicio_id' => Servicio::factory(),
            'estado' => EstadoCita::Reservada,
        ];
    }

    public function para(Odontologo $odontologo, string $inicioLocal, int $minutos = 30): static
    {
        [$fecha, $hora] = explode(' ', $inicioLocal);
        $inicio = Fecha::dia($fecha)->setTimeFromTimeString($hora);

        return $this->state([
            'odontologo_id' => $odontologo->id,
            'creada_por' => $odontologo->user_id,
            'inicio' => $inicio,
            'fin' => $inicio->addMinutes($minutos),
        ]);
    }
}
