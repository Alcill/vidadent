<?php

namespace App\Services;

use App\Support\ImagenDeMarca;
use Illuminate\Support\Facades\File;

/**
 * @phpstan-type Pieza array{archivo: string, ancho: float, alto: float}
 * @phpstan-type Imagen array{url: string, ancho: float, alto: float}
 */
class Marca
{
    private const INDICE = 'marca.json';

    /** @var array{logo: Pieza, capas: list<Pieza>}|false|null */
    private array|false|null $indice = null;

    /**
     * @return Imagen|null
     */
    public function logo(): ?array
    {
        $indice = $this->indice();

        return $indice === null ? null : $this->imagen($indice['logo']);
    }

    /**
     * De atrás hacia adelante.
     *
     * @return list<Imagen>
     */
    public function capas(): array
    {
        return array_map($this->imagen(...), $this->indice()['capas'] ?? []);
    }

    public function ruta(string $archivo): ?string
    {
        return in_array($archivo, $this->archivos(), true) ? $this->carpeta($archivo) : null;
    }

    /**
     * @param  list<ImagenDeMarca>  $capas
     */
    public function guardar(ImagenDeMarca $logo, array $capas): void
    {
        File::ensureDirectoryExists($this->carpeta());

        $indice = [
            'logo' => $this->escribir($logo, 'logo'),
            'capas' => array_map(
                fn (ImagenDeMarca $capa, int $i): array => $this->escribir($capa, 'capa-'.($i + 1)),
                $capas,
                array_keys($capas),
            ),
        ];

        File::replace($this->carpeta(self::INDICE), json_encode($indice, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT));
        $this->indice = $indice;

        foreach (File::files($this->carpeta()) as $archivo) {
            if (preg_match('/^(logo|capa-\d)-[0-9a-f]{16}\.(svg|png)$/', $archivo->getFilename())
                && ! in_array($archivo->getFilename(), $this->archivos(), true)) {
                File::delete($archivo->getPathname());
            }
        }
    }

    public function quitar(): bool
    {
        $habia = File::isDirectory($this->carpeta());
        File::deleteDirectory($this->carpeta());
        $this->indice = null;

        return $habia;
    }

    /**
     * @return Pieza
     */
    private function escribir(ImagenDeMarca $imagen, string $parte): array
    {
        $archivo = $imagen->nombre($parte);
        File::put($this->carpeta($archivo), $imagen->contenido);

        return ['archivo' => $archivo, 'ancho' => $imagen->lienzo[2], 'alto' => $imagen->lienzo[3]];
    }

    /**
     * @return array{logo: Pieza, capas: list<Pieza>}|null
     */
    private function indice(): ?array
    {
        return ($this->indice ??= $this->leer()) ?: null;
    }

    /**
     * Si falta un archivo, no hay logo.
     *
     * @return array{logo: Pieza, capas: list<Pieza>}|false
     */
    private function leer(): array|false
    {
        $indice = is_file($this->carpeta(self::INDICE))
            ? json_decode((string) file_get_contents($this->carpeta(self::INDICE)), true)
            : null;

        if (! isset($indice['logo'], $indice['capas'])) {
            return false;
        }

        return array_all([$indice['logo'], ...$indice['capas']], fn (array $pieza): bool => is_file($this->carpeta($pieza['archivo'])))
            ? $indice
            : false;
    }

    /**
     * @return list<string>
     */
    private function archivos(): array
    {
        $indice = $this->indice();

        return $indice === null ? [] : array_column([$indice['logo'], ...$indice['capas']], 'archivo');
    }

    /**
     * @param  Pieza  $pieza
     * @return Imagen
     */
    private function imagen(array $pieza): array
    {
        return ['url' => route('marca', $pieza['archivo'], absolute: false), 'ancho' => $pieza['ancho'], 'alto' => $pieza['alto']];
    }

    private function carpeta(string $archivo = ''): string
    {
        return rtrim(config()->string('vidadent.marca').'/'.$archivo, '/');
    }
}
