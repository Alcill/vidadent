<?php

namespace App\Listeners;

use App\Support\DestinoDeCorreo;
use Illuminate\Mail\Events\MessageSending;
use Symfony\Component\Mime\Address;

class DetenerCorreosReservados
{
    public function handle(MessageSending $event): ?bool
    {
        $correo = $event->message;
        $salen = fn (array $destinos): array => array_values(array_filter(
            $destinos,
            fn (Address $destino): bool => DestinoDeCorreo::sale($destino->getAddress()),
        ));

        $para = $salen($correo->getTo());

        if ($para === []) {
            return false;
        }

        $correo->to(...$para);
        $correo->cc(...$salen($correo->getCc()));
        $correo->bcc(...$salen($correo->getBcc()));

        return null;
    }
}
