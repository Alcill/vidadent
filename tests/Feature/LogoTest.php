<?php

use App\Models\User;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->carpeta = storage_path('framework/testing/marca-'.getmypid());
    $this->origen = storage_path('framework/testing/origen-'.getmypid());
    config(['vidadent.marca' => $this->carpeta]);
    File::ensureDirectoryExists($this->origen);
});

afterEach(function () {
    File::deleteDirectory($this->carpeta);
    File::deleteDirectory($this->origen);
});

function figura(string $nombre): string
{
    return base_path("tests/figuras/{$nombre}.svg");
}

function archivoDeLogo(string $nombre, string $contenido): string
{
    $ruta = test()->origen.'/'.$nombre;
    File::put($ruta, $contenido);

    return $ruta;
}

function svgCon(string $adentro, string $atributos = 'viewBox="0 0 20 10"'): string
{
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '.$atributos.'>'.$adentro.'</svg>';
}

function pngDe(string $fila, int $ancho, int $color = 6, array $extras = [], int $bits = 8): string
{
    $parte = fn (string $tipo, string $datos): string => pack('N', strlen($datos)).$tipo.$datos.pack('N', crc32($tipo.$datos));
    $png = "\x89PNG\r\n\x1a\n".$parte('IHDR', pack('NNCCCCC', $ancho, 1, $bits, $color, 0, 0, 0));

    foreach ($extras as $tipo => $datos) {
        $png .= $parte($tipo, $datos);
    }

    return $png.$parte('IDAT', (string) gzcompress($fila)).$parte('IEND', '');
}

test('pone el logo entero y todas las páginas lo reciben', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo')])
        ->expectsOutputToContain('Logo puesto.')
        ->assertSuccessful();

    $this->get(route('login'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('logo.ancho', 240)
        ->where('logo.alto', 100)
        ->where('logo.url', fn (string $url): bool => (bool) preg_match('~^/marca/logo-[0-9a-f]{16}\.svg$~', $url)));
    $this->get(route('portada'))->assertInertia(fn (Pagina $pagina) => $pagina->has('logo')->where('capas', []));
});

test('pone las capas en el orden en que llegan', function () {
    $this->artisan('vidadent:logo', [
        'ruta' => figura('logo'),
        '--capa' => [figura('capa-1'), figura('capa-2'), figura('capa-3'), figura('capa-4')],
    ])->assertSuccessful();

    $this->get(route('portada'))->assertInertia(function (Pagina $pagina) {
        $pagina->has('capas', 4);

        foreach ($pagina->toArray()['props']['capas'] as $i => $capa) {
            expect(file_get_contents(test()->carpeta.'/'.basename($capa['url'])))->toBe(file_get_contents(figura('capa-'.($i + 1))));
        }
    });
});

test('el archivo se entrega como imagen y sin poder ejecutar nada', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo')])->assertSuccessful();
    $url = $this->get(route('login'))->inertiaProps('logo.url');

    $respuesta = $this->get($url)->assertOk()
        ->assertHeader('Content-Type', 'image/svg+xml')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertCookieMissing(config('session.cookie'));

    expect($respuesta->headers->get('Content-Security-Policy'))->toContain("default-src 'none'")->toContain('sandbox');
    $this->get('/marca/marca.json')->assertNotFound();
    $this->get('/marca/logo.svg')->assertNotFound();
    $this->get('/marca/..%2F..%2F.env')->assertNotFound();
});

test('sin logo no llega nada', function () {
    $this->get(route('portada'))->assertInertia(fn (Pagina $pagina) => $pagina->where('logo', null)->where('capas', []));
});

test('si falta un archivo es como no tener logo', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo')])->assertSuccessful();
    File::delete(File::glob($this->carpeta.'/logo-*'));

    $this->get(route('portada'))->assertInertia(fn (Pagina $pagina) => $pagina->where('logo', null));
});

test('quitar saca todo, y se puede repetir', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo'), '--capa' => [figura('capa-1')]])->assertSuccessful();
    $this->artisan('vidadent:logo', ['--quitar' => true])->expectsOutputToContain('Logo quitado.')->assertSuccessful();

    expect(File::exists($this->carpeta))->toBeFalse();
    $this->get(route('portada'))->assertInertia(fn (Pagina $pagina) => $pagina->where('logo', null));
    $this->artisan('vidadent:logo', ['--quitar' => true])->expectsOutputToContain('No había logo.')->assertSuccessful();
});

test('un logo nuevo reemplaza al anterior sin dejar restos', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo'), '--capa' => [figura('capa-1'), figura('capa-2')]])->assertSuccessful();
    $this->artisan('vidadent:logo', ['ruta' => figura('capa-3')])->assertSuccessful();

    expect(File::files($this->carpeta))->toHaveCount(2);
});

test('un archivo que no sirve no cambia el logo que había', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo')])->assertSuccessful();
    $antes = $this->get(route('login'))->inertiaProps('logo.url');
    $malo = archivoDeLogo('nota.txt', 'Hola');

    $this->artisan('vidadent:logo', ['ruta' => figura('capa-1'), '--capa' => [$malo]])
        ->expectsOutputToContain('No es un SVG ni un PNG.')
        ->assertFailed();

    expect($this->get(route('login'))->inertiaProps('logo.url'))->toBe($antes);
});

test('rechaza lo que no sirve y dice por qué', function (string $contenido, string $motivo) {
    $this->artisan('vidadent:logo', ['ruta' => archivoDeLogo('logo', $contenido)])
        ->expectsOutputToContain($motivo)
        ->assertFailed();

    expect(File::exists($this->carpeta))->toBeFalse();
})->with([
    'texto' => ['Hola', 'No es un SVG ni un PNG.'],
    'vacío' => ['', 'No es un SVG ni un PNG.'],
    'una página' => ['<html><body>Hola</body></html>', 'No es un SVG ni un PNG.'],
    'muy pesado' => [str_repeat(' ', 2 * 1024 * 1024 + 1), 'Pesa más de 2 MB.'],
    'script' => [svgCon('<script>alert(1)</script>'), 'El SVG trae código'],
    'script con prefijo' => ['<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><s:script/></s:svg>', 'El SVG trae código'],
    'evento' => [svgCon('<path d="M0 0" onload="alert(1)"/>'), 'El SVG trae código'],
    'página adentro' => [svgCon('<foreignObject><b xmlns="http://www.w3.org/1999/xhtml">Hola</b></foreignObject>'), 'El SVG trae código'],
    'animación' => [svgCon('<path d="M0 0"><set attributeName="d" to="M1 1"/></path>'), 'El SVG trae código'],
    'enlace con código' => [svgCon('<use xlink:href="java&#10;script:alert(1)"/>'), 'El SVG trae código'],
    'entidades' => ['<!DOCTYPE svg [<!ENTITY a SYSTEM "file:///etc/passwd">]>'.svgCon('<text>&a;</text>'), 'El SVG trae código'],
    'hoja de estilo' => ['<?xml-stylesheet href="https://example.com/a.css"?>'.svgCon('<path d="M0 0"/>'), 'El SVG trae código'],
    'imagen de afuera' => [svgCon('<image href="https://example.com/a.png"/>'), 'El SVG usa archivos de afuera.'],
    'estilo de afuera' => [svgCon('<style>path{fill:url("https://example.com/a.svg#a")}</style><path d="M0 0"/>'), 'El SVG usa archivos de afuera.'],
    'sin medidas' => [svgCon('<path d="M0 0"/>', ''), 'El SVG no dice cuánto mide.'],
    'sin dibujo' => [svgCon(''), 'El SVG está vacío.'],
    'PNG con fondo' => [pngDe("\0".str_repeat("\xff", 8), 2), 'El PNG no tiene el fondo transparente.'],
    'PNG sin canal' => [pngDe("\0".str_repeat("\xff", 6), 2, 2), 'El PNG no tiene el fondo transparente.'],
    'PNG enorme' => [pngDe("\0\0\0\0\0", 7000), 'Mide más de 6000 píxeles por lado.'],
    'PNG cortado' => [substr(pngDe("\0\0\0\0\0", 1), 0, -8), 'El PNG está dañado.'],
]);

test('acepta PNG con fondo transparente', function (string $png) {
    $this->artisan('vidadent:logo', ['ruta' => archivoDeLogo('logo.png', $png)])->assertSuccessful();

    $url = $this->get(route('login'))->inertiaProps('logo.url');
    $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png');
})->with([
    'normal' => [pngDe("\0\xff\xff\xff\xff\0\0\0\0", 2)],
    'con filtro' => [pngDe("\1\xff\xff\xff\xff\0\0\0\1", 2)],
    'gris' => [pngDe("\0\xff\xff\x10\0", 2, 4)],
    'paleta' => [pngDe("\0\x10", 2, 3, ['PLTE' => "\0\0\0\xff\xff\xff", 'tRNS' => "\0"], 4)],
]);

test('las capas miden lo mismo y son hasta 4', function () {
    $otra = archivoDeLogo('otra.svg', svgCon('<path d="M0 0"/>'));

    $this->artisan('vidadent:logo', ['ruta' => figura('logo'), '--capa' => [figura('capa-1'), $otra]])
        ->expectsOutputToContain('Las capas no tienen el mismo tamaño de lienzo.')
        ->assertFailed();
    $this->artisan('vidadent:logo', ['ruta' => figura('logo'), '--capa' => array_fill(0, 5, figura('capa-1'))])
        ->expectsOutputToContain('Son hasta 4 capas.')
        ->assertFailed();
    $this->artisan('vidadent:logo')->expectsOutputToContain('Escribe la ruta del logo')->assertFailed();
});

test('el logo no cambia lo que ve cada rol', function () {
    $this->artisan('vidadent:logo', ['ruta' => figura('logo')])->assertSuccessful();

    $this->actingAs(User::factory()->odontologo()->create())->get(route('sistema'))->assertForbidden();
});
