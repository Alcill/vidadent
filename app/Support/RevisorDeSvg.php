<?php

namespace App\Support;

use App\Exceptions\LogoRechazado;
use DOMDocument;
use DOMElement;
use DOMXPath;

class RevisorDeSvg
{
    private const SVG = 'http://www.w3.org/2000/svg';

    private const DIBUJO = [
        'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc', 'metadata', 'style', 'switch', 'view',
        'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'image',
        'text', 'tspan', 'textPath', 'marker', 'pattern', 'mask', 'clipPath', 'filter',
        'linearGradient', 'radialGradient', 'stop',
    ];

    private const PROHIBIDO = ['script', 'handler', 'listener'];

    /**
     * @return array{float, float, float, float}
     */
    public static function revisar(string $svg): array
    {
        $raiz = self::abrir($svg);
        $buscador = new DOMXPath($raiz->ownerDocument ?? throw self::noEsImagen());

        if (self::contar($buscador, '//processing-instruction()') > 0) {
            throw self::conCodigo();
        }

        foreach ($buscador->query('//*') ?: [] as $elemento) {
            if ($elemento instanceof DOMElement) {
                self::revisarElemento($elemento);
            }
        }

        if (self::contar($buscador, '//*[local-name()!="svg" and local-name()!="metadata"]') === 0) {
            throw new LogoRechazado('El SVG está vacío.');
        }

        return self::lienzo($raiz);
    }

    private static function abrir(string $svg): DOMElement
    {
        $documento = new DOMDocument;
        $antes = libxml_use_internal_errors(true);
        $abierto = $svg !== '' && $documento->loadXML($svg, LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($antes);
        $raiz = $documento->documentElement;

        if (! $abierto || $raiz === null || $raiz->localName !== 'svg' || $raiz->namespaceURI !== self::SVG) {
            throw self::noEsImagen();
        }

        if ($documento->doctype?->internalSubset) {
            throw self::conCodigo();
        }

        return $raiz;
    }

    private static function revisarElemento(DOMElement $elemento): void
    {
        $nombre = (string) $elemento->localName;
        $espacio = (string) $elemento->namespaceURI;
        $esFiltro = str_starts_with($nombre, 'fe');

        if (in_array(strtolower($nombre), self::PROHIBIDO, true)
            || $espacio === '' || str_contains($espacio, 'xhtml')
            || ($espacio === self::SVG && ! $esFiltro && ! in_array($nombre, self::DIBUJO, true))) {
            throw self::conCodigo();
        }

        if ($nombre === 'style') {
            self::revisarEstilo($elemento->textContent);
        }

        foreach ($elemento->attributes as $atributo) {
            $clave = strtolower((string) $atributo->localName);
            $valor = (string) $atributo->nodeValue;

            if (str_starts_with($clave, 'on') || preg_match('/(java|vb)script:/i', (string) preg_replace('/[\s\x00-\x1f]+/', '', $valor))) {
                throw self::conCodigo();
            }

            if ($espacio === self::SVG && in_array($clave, ['href', 'src'], true)
                && ! preg_match('~^\s*(#|data:image/(png|jpeg|webp|gif);base64,)~i', $valor)) {
                throw self::deAfuera();
            }

            self::revisarEstilo($valor);
        }
    }

    private static function revisarEstilo(string $estilo): void
    {
        if (preg_match('~@import|url\(\s*["\']?\s*(?!["\'\s#]|data:(image|font)/)~i', $estilo)) {
            throw self::deAfuera();
        }
    }

    /**
     * @return array{float, float, float, float}
     */
    private static function lienzo(DOMElement $raiz): array
    {
        $vista = array_map(floatval(...), preg_split('/[\s,]+/', trim($raiz->getAttribute('viewBox')), flags: PREG_SPLIT_NO_EMPTY) ?: []);

        if (count($vista) !== 4) {
            $medida = fn (string $lado): float => preg_match('/^\s*([\d.]+)(px)?\s*$/', $raiz->getAttribute($lado), $partes) ? (float) $partes[1] : 0.0;
            $vista = [0.0, 0.0, $medida('width'), $medida('height')];
        }

        if ($vista[2] <= 0 || $vista[3] <= 0) {
            throw new LogoRechazado('El SVG no dice cuánto mide.');
        }

        return $vista;
    }

    private static function contar(DOMXPath $buscador, string $que): int
    {
        $hallados = $buscador->query($que);

        return $hallados === false ? 0 : $hallados->length;
    }

    private static function noEsImagen(): LogoRechazado
    {
        return new LogoRechazado('No es un SVG ni un PNG.');
    }

    private static function conCodigo(): LogoRechazado
    {
        return new LogoRechazado('El SVG trae código o partes que no son dibujo.');
    }

    private static function deAfuera(): LogoRechazado
    {
        return new LogoRechazado('El SVG usa archivos de afuera.');
    }
}
