<?php

namespace Database\Factories;

use App\Models\Paciente;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Paciente>
 */
class PacienteFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'nombre' => fake()->name(),
            'telefono' => '+59100000000',
        ];
    }

    public function titularDe(User $user): static
    {
        return $this->state(['user_id' => $user->id, 'es_titular' => true, 'nombre' => $user->name]);
    }
}
