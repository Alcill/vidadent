<?php

namespace App\Console\Commands;

use App\Models\EventoSeguridad;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('vidadent:borrar-eventos')]
#[Description('Borra los eventos de seguridad antiguos')]
class BorrarEventosCommand extends Command
{
    public function handle(): int
    {
        $dias = config()->integer('vidadent.dias_eventos_seguridad');
        $borrados = EventoSeguridad::where('creado_en', '<', now()->subDays($dias))->delete();

        $this->components->info("Eventos borrados, {$borrados}.");

        return self::SUCCESS;
    }
}
