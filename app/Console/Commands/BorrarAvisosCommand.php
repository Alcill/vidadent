<?php

namespace App\Console\Commands;

use App\Models\Aviso;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('vidadent:borrar-avisos')]
#[Description('Borra los avisos antiguos')]
class BorrarAvisosCommand extends Command
{
    public function handle(): int
    {
        $borrados = Aviso::where('creado_en', '<', now()->subDays(config()->integer('vidadent.dias_avisos')))->delete();

        $this->components->info("Avisos borrados, {$borrados}.");

        return self::SUCCESS;
    }
}
