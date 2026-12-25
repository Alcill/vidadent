<?php

namespace App\Console\Commands;

use App\Support\DestinoDeCorreo;
use App\Support\FalloDeCorreo;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Throwable;

#[Signature('vidadent:probar-correo {correo : Dirección que lo recibe}')]
#[Description('Envía un correo de prueba y dice si salió')]
class ProbarCorreoCommand extends Command
{
    public function handle(): int
    {
        $correo = (string) $this->argument('correo');

        if (Validator::make(['correo' => $correo], ['correo' => ['required', 'email']])->fails()) {
            return $this->fallar('Esa dirección no es válida.');
        }

        if (config('mail.default') !== 'smtp') {
            return $this->fallar('El envío está apagado. En .env, MAIL_MAILER tiene que ser smtp.');
        }

        if (! DestinoDeCorreo::sale($correo)) {
            return $this->fallar('Esa dirección es de ejemplo y no recibe nada. Usa una tuya.');
        }

        if (! DestinoDeCorreo::dePrueba() && DestinoDeCorreo::reservado(config()->string('mail.from.address'))) {
            return $this->fallar('Falta el remitente. En .env, MAIL_FROM_ADDRESS tiene que ser tu cuenta de correo.');
        }

        try {
            Mail::raw('Si lees esto, el correo de Vidadent funciona.', fn (Message $mensaje) => $mensaje
                ->to($correo)
                ->subject('Prueba de correo de Vidadent'));
        } catch (Throwable $e) {
            return $this->fallar(FalloDeCorreo::explicar($e));
        }

        $this->components->info(DestinoDeCorreo::dePrueba()
            ? 'Salió, pero a la bandeja de prueba. Míralo en Mailpit, no llegó a internet.'
            : 'Salió. Si no lo ves en un minuto, revisa la carpeta de spam.');

        return self::SUCCESS;
    }

    private function fallar(string $motivo): int
    {
        $this->components->error($motivo);

        return self::FAILURE;
    }
}
