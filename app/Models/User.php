<?php

namespace App\Models;

use App\Enums\Rol;
use Carbon\CarbonInterface;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property CarbonInterface|null $email_verified_at
 * @property string|null $correo_pendiente
 * @property string|null $password
 * @property Rol $rol
 * @property string|null $google_id
 * @property CarbonInterface|null $suspendida_en
 * @property int $sesiones_version
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property CarbonInterface|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read Paciente|null $titular
 * @property-read Odontologo|null $odontologo
 */
#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'google_id', 'sesiones_version', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, TwoFactorAuthenticatable;

    protected $attributes = ['sesiones_version' => 1];

    /** @return HasMany<Paciente, $this> */
    public function pacientes(): HasMany
    {
        return $this->hasMany(Paciente::class);
    }

    /** @return HasOne<Paciente, $this> */
    public function titular(): HasOne
    {
        return $this->hasOne(Paciente::class)->where('es_titular', true);
    }

    /** @return HasOne<Odontologo, $this> */
    public function odontologo(): HasOne
    {
        return $this->hasOne(Odontologo::class);
    }

    public function esPaciente(): bool
    {
        return $this->rol === Rol::Paciente;
    }

    public function estaSuspendida(): bool
    {
        return $this->suspendida_en !== null;
    }

    public function tieneClave(): bool
    {
        return $this->password !== null;
    }

    public function cerrarSesiones(): void
    {
        $this->forceFill([
            'sesiones_version' => $this->sesiones_version + 1,
            'correo_pendiente' => null,
            'remember_token' => Str::random(60),
        ])->save();

        if ($this->rol === Rol::Odontologo) {
            $this->odontologo?->forceFill(['correo_avisos_pendiente' => null])->save();
        }
    }

    /** @return Attribute<string, string> */
    protected function email(): Attribute
    {
        return Attribute::make(set: fn (string $valor): string => Str::lower($valor));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'rol' => Rol::class,
            'suspendida_en' => 'datetime',
            'sesiones_version' => 'integer',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
