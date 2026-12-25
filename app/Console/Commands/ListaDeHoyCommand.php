<?php

namespace App\Console\Commands;

use App\Services\AvisosDelOdontologo;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('vidadent:lista-de-hoy')]
#[Description('Envía al odontólogo la lista de la mañana, una vez al día')]
class ListaDeHoyCommand extends Command
{
    public function handle(AvisosDelOdontologo $avisos): int
    {
        $this->components->info($avisos->listaDeLaManana()
            ? 'La lista de hoy entró en la cola de envío.'
            : 'No hay lista para enviar ahora.');

        return self::SUCCESS;
    }
}
