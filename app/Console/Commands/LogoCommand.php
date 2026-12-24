<?php

namespace App\Console\Commands;

use App\Exceptions\LogoRechazado;
use App\Services\Marca;
use App\Support\ImagenDeMarca;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('vidadent:logo
    {ruta? : El logo, SVG o PNG con fondo transparente, hasta 2 MB}
    {--capa=* : Una parte del logo, hasta 4, de atrás hacia adelante}
    {--quitar : Saca el logo}')]
#[Description('Pone o saca el logo del consultorio')]
class LogoCommand extends Command
{
    private const CAPAS = 4;

    public function handle(Marca $marca): int
    {
        if ($this->option('quitar')) {
            $this->components->info($marca->quitar() ? 'Logo quitado.' : 'No había logo.');

            return self::SUCCESS;
        }

        $ruta = $this->argument('ruta');
        $rutas = $this->option('capa');

        if ($ruta === null) {
            return $this->rechazar('Escribe la ruta del logo, o usa --quitar.');
        }

        if (count($rutas) > self::CAPAS) {
            return $this->rechazar('Son hasta '.self::CAPAS.' capas.');
        }

        $logo = $this->revisar($ruta);
        $capas = array_map(fn (?string $capa): ?ImagenDeMarca => $this->revisar((string) $capa), array_values($rutas));

        if ($logo === null || in_array(null, $capas, true)) {
            return $this->rechazar('No se cambió nada.');
        }

        if (array_any($capas, fn (ImagenDeMarca $capa): bool => $capa->lienzo !== $capas[0]->lienzo)) {
            return $this->rechazar('Las capas no tienen el mismo tamaño de lienzo. No se cambió nada.');
        }

        $marca->guardar($logo, $capas);
        $this->components->info($capas === [] ? 'Logo puesto.' : 'Logo puesto, con '.count($capas).' capas.');

        return self::SUCCESS;
    }

    private function revisar(string $ruta): ?ImagenDeMarca
    {
        try {
            $imagen = ImagenDeMarca::desde($ruta);
        } catch (LogoRechazado $e) {
            $this->components->error(basename($ruta).' no sirve. '.$e->getMessage());

            return null;
        }

        $this->components->twoColumnDetail(basename($ruta), 'Sirve');

        return $imagen;
    }

    private function rechazar(string $motivo): int
    {
        $this->components->error($motivo);

        return self::FAILURE;
    }
}
