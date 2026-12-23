<?php

namespace App\Console\Commands;

use App\Actions\CrearPersonal;
use App\Enums\Rol;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

use function Laravel\Prompts\password;
use function Laravel\Prompts\select;
use function Laravel\Prompts\text;

#[Signature('vidadent:crear-personal')]
#[Description('Crea la cuenta del odontólogo o del administrador')]
class CrearPersonalCommand extends Command
{
    public function handle(CrearPersonal $crear): int
    {
        $rol = Rol::from((string) select('Rol', [
            Rol::Odontologo->value => 'Odontólogo',
            Rol::Administrador->value => 'Administrador',
        ]));

        $datos = [
            'nombre' => trim(text('Nombre completo')),
            'email' => Str::lower(trim(text('Correo'))),
            'password' => password('Contraseña, al menos 12 caracteres'),
            'password_confirmation' => password('Repite la contraseña'),
        ];

        $validador = Validator::make($datos, [
            'nombre' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique(User::class)],
            'password' => ['required', 'string', 'min:'.$rol->minimoClave(), 'max:72', 'confirmed'],
        ]);

        if ($validador->fails()) {
            foreach ($validador->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        $crear->handle($rol, $datos['nombre'], $datos['email'], $datos['password']);

        $this->components->info('Cuenta creada. Ya puede ingresar con su correo y contraseña.');

        return self::SUCCESS;
    }
}
