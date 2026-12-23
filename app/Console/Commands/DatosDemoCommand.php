<?php

namespace App\Console\Commands;

use App\Actions\CargarAgendaDemo;
use App\Exceptions\ReservaRechazada;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('vidadent:datos-demo')]
#[Description('Llena la agenda con pacientes y citas inventados')]
class DatosDemoCommand extends Command
{
    public function handle(CargarAgendaDemo $cargar): int
    {
        if (! app()->isLocal()) {
            $this->components->error('Solo se puede usar en local.');

            return self::FAILURE;
        }

        try {
            $citas = $cargar->handle();
        } catch (ReservaRechazada $e) {
            $this->components->error($e->getMessage());

            return self::FAILURE;
        }

        $this->components->info($citas === 0 ? 'Los datos de ejemplo ya estaban cargados.' : "Citas de ejemplo creadas, {$citas}.");

        return self::SUCCESS;
    }
}
