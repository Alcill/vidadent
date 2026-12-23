<?php

namespace App\Actions;

use App\Enums\Rol;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\DB;

class RegistrarPaciente
{
    public function __construct(private CrearTitular $crearTitular) {}

    public function handle(string $nombre, string $email, string $telefono, string $password, bool $aceptaMensajes): User
    {
        $user = DB::transaction(function () use ($nombre, $email, $telefono, $password, $aceptaMensajes): User {
            $user = new User(['name' => $nombre, 'email' => $email, 'password' => $password]);
            $user->rol = Rol::Paciente;
            $user->save();

            $this->crearTitular->handle($user, $nombre, $telefono, $aceptaMensajes);

            return $user;
        });

        event(new Registered($user));

        return $user;
    }
}
