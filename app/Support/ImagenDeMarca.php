<?php

namespace App\Support;

use App\Exceptions\LogoRechazado;

/**
 * Un logo ya revisado, en SVG o PNG.
 */
final readonly class ImagenDeMarca
{
    private const PESO_MAXIMO = 2 * 1024 * 1024;

    /**
     * @param  'svg'|'png'  $tipo
     * @param  array{float, float, float, float}  $lienzo  Origen, ancho y alto
     */
    private function __construct(
        public string $contenido,
        public string $tipo,
        public array $lienzo,
    ) {}

    public static function desde(string $ruta): self
    {
        if (! is_file($ruta) || ! is_readable($ruta)) {
            throw new LogoRechazado('No se encuentra el archivo o no se puede leer.');
        }

        if (filesize($ruta) > self::PESO_MAXIMO) {
            throw new LogoRechazado('Pesa más de 2 MB.');
        }

        $contenido = (string) file_get_contents($ruta);

        return str_starts_with($contenido, RevisorDePng::FIRMA)
            ? new self($contenido, 'png', RevisorDePng::revisar($contenido))
            : new self($contenido, 'svg', RevisorDeSvg::revisar($contenido));
    }

    public function nombre(string $parte): string
    {
        return $parte.'-'.substr(hash('sha256', $this->contenido), 0, 16).'.'.$this->tipo;
    }
}
