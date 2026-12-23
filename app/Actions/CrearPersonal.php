<?php

namespace App\Actions;

use App\Enums\Rol;
use App\Models\Odontologo;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CrearPersonal
{
    public function handle(Rol $rol, string $nombre, string $email, string $password): User
    {
        return DB::transaction(function () use ($rol, $nombre, $email, $password): User {
            $user = new User(['name' => $nombre, 'email' => $email, 'password' => $password]);
            $user->rol = $rol;
            $user->email_verified_at = now();
            $user->save();

            if ($rol === Rol::Odontologo) {
                $user->odontologo()->save(new Odontologo(['nombre' => $nombre]));
            }

            return $user;
        });
    }
}
