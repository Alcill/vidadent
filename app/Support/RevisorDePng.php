<?php

namespace App\Support;

use App\Exceptions\LogoRechazado;

class RevisorDePng
{
    public const FIRMA = "\x89PNG\r\n\x1a\n";

    private const LADO_MAXIMO = 6000;

    private const PALETA = 3;

    private const CANALES = [4 => 2, 6 => 4];

    /**
     * @return array{float, float, float, float}
     */
    public static function revisar(string $png): array
    {
        $partes = self::partes($png);
        $cabecera = unpack('Nancho/Nalto/Cbits/Ccolor/Ccompresion/Cfiltro/Centrelazado', str_pad($partes['IHDR'] ?? '', 13, "\0"));

        if ($cabecera === false || $cabecera['ancho'] < 1 || $cabecera['alto'] < 1 || ! isset($partes['IDAT'])) {
            throw self::danado();
        }

        if (max($cabecera['ancho'], $cabecera['alto']) > self::LADO_MAXIMO) {
            throw new LogoRechazado('Mide más de '.self::LADO_MAXIMO.' píxeles por lado.');
        }

        if (! self::dejaVerElFondo($cabecera, $partes)) {
            throw new LogoRechazado('El PNG no tiene el fondo transparente.');
        }

        return [0.0, 0.0, (float) $cabecera['ancho'], (float) $cabecera['alto']];
    }

    /**
     * @return array<string, string>
     */
    private static function partes(string $png): array
    {
        $partes = [];
        $lugar = strlen(self::FIRMA);

        while ($lugar + 12 <= strlen($png)) {
            $largo = (int) (unpack('N', $png, $lugar)[1] ?? 0);
            $tipo = substr($png, $lugar + 4, 4);
            $datos = substr($png, $lugar + 8, $largo);

            if (strlen($datos) !== $largo || pack('N', crc32($tipo.$datos)) !== substr($png, $lugar + 8 + $largo, 4)) {
                break;
            }

            if ($tipo === 'IEND') {
                return $partes;
            }

            $partes[$tipo] = ($partes[$tipo] ?? '').$datos;
            $lugar += 12 + $largo;
        }

        throw self::danado();
    }

    /**
     * Basta mirar la primera fila.
     *
     * @param  array<string, int>  $cabecera
     * @param  array<string, string>  $partes
     */
    private static function dejaVerElFondo(array $cabecera, array $partes): bool
    {
        ['ancho' => $ancho, 'bits' => $bits, 'color' => $color] = $cabecera;

        if (! isset(self::CANALES[$color]) && ($color !== self::PALETA || ! isset($partes['tRNS']))) {
            return false;
        }

        $ancho = $cabecera['entrelazado'] === 1 ? intdiv($ancho + 7, 8) : $ancho;
        $porPixel = $bits * (self::CANALES[$color] ?? 1);
        $fila = self::primeraFila($partes['IDAT'], intdiv($ancho * $porPixel + 7, 8), max(1, intdiv($porPixel, 8)));

        for ($x = 0; $x < $ancho; $x++) {
            if ($color === self::PALETA) {
                $indice = ($fila[intdiv($x * $bits, 8)] >> (8 - $bits - $x * $bits % 8)) & ((1 << $bits) - 1);
                $opaco = ord($partes['tRNS'][$indice] ?? "\xff");
            } else {
                $opaco = $fila[intdiv(($x + 1) * $porPixel, 8) - intdiv($bits, 8)];
            }

            if ($opaco === 0) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return list<int>
     */
    private static function primeraFila(string $datos, int $largo, int $paso): array
    {
        $inflador = inflate_init(ZLIB_ENCODING_DEFLATE);
        $fila = '';

        foreach (str_split($datos, 4096) as $trozo) {
            $abierto = $inflador === false ? false : @inflate_add($inflador, $trozo);

            if ($abierto === false) {
                throw self::danado();
            }

            $fila .= $abierto;

            if (strlen($fila) > $largo) {
                break;
            }
        }

        if (strlen($fila) <= $largo) {
            throw self::danado();
        }

        $filtro = ord($fila[0]);
        $bytes = [];

        // Sin fila de arriba
        for ($i = 0; $i < $largo; $i++) {
            $izquierda = $bytes[$i - $paso] ?? 0;
            $bytes[] = (ord($fila[$i + 1]) + match ($filtro) {
                0, 2 => 0,
                1, 4 => $izquierda,
                3 => intdiv($izquierda, 2),
                default => throw self::danado(),
            }) & 0xFF;
        }

        return $bytes;
    }

    private static function danado(): LogoRechazado
    {
        return new LogoRechazado('El PNG está dañado.');
    }
}
