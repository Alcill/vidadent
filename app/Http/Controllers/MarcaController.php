<?php

namespace App\Http\Controllers;

use App\Services\Marca;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MarcaController extends Controller
{
    public function __invoke(string $archivo, Marca $marca): BinaryFileResponse
    {
        $ruta = $marca->ruta($archivo) ?? abort(404);

        return response()->file($ruta, [
            'Content-Type' => str_ends_with($archivo, '.svg') ? 'image/svg+xml' : 'image/png',
            'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; sandbox",
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }
}
