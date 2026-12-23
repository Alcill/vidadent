<?php

namespace App\Actions;

use App\Enums\Rol;
use App\Enums\TipoEvento;
use App\Models\Odontologo;
use App\Models\User;
use App\Services\RegistroDeSeguridad;
use Illuminate\Support\Facades\DB;

class CrearPersonal
{
    public function __construct(private CargarHorarioInicial $cargarHorario, private RegistroDeSeguridad $registro) {}

    public function handle(Rol $rol, string $nombre, string $email, string $password): User
    {
        return DB::transaction(function () use ($rol, $nombre, $email, $password): User {
            $user = new User(['name' => $nombre, 'email' => $email, 'password' => $password]);
            $user->rol = $rol;
            $user->email_verified_at = now();
            $user->save();

            if ($rol === Rol::Odontologo) {
                $odontologo = new Odontologo(['nombre' => $nombre]);
                $user->odontologo()->save($odontologo);
                $this->cargarHorario->handle($odontologo);
            }

            $this->registro->anotar(TipoEvento::PersonalCreado, $user);

            return $user;
        });
    }
}
