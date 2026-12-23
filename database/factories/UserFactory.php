<?php

namespace Database\Factories;

use App\Enums\Rol;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'rol' => Rol::Paciente,
            'remember_token' => Str::random(10),
        ];
    }

    public function paciente(): static
    {
        return $this->afterCreating(fn (User $user) => Paciente::factory()->titularDe($user)->create());
    }

    public function odontologo(): static
    {
        return $this->state(['rol' => Rol::Odontologo])->afterCreating(
            fn (User $user) => $user->odontologo()->save(new Odontologo(['nombre' => $user->name])),
        );
    }

    public function administrador(): static
    {
        return $this->state(['rol' => Rol::Administrador]);
    }

    public function suspendida(): static
    {
        return $this->state(['suspendida_en' => now()]);
    }

    public function sinClave(): static
    {
        return $this->state(['password' => null]);
    }

    public function unverified(): static
    {
        return $this->state(['email_verified_at' => null]);
    }

    public function withTwoFactor(): static
    {
        return $this->state([
            'two_factor_secret' => encrypt('ABCDEFGHIJKLMNOP'),
            'two_factor_recovery_codes' => encrypt((string) json_encode(['codigo-de-prueba'])),
            'two_factor_confirmed_at' => now(),
        ]);
    }
}
