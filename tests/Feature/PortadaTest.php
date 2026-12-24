<?php

use App\Models\Servicio;
use Inertia\Testing\AssertableInertia as Pagina;

test('la portada muestra los datos reales', function () {
    odontologoConHorario();
    Servicio::factory()->create(['nombre' => 'Limpieza', 'precio' => '150.00']);
    Servicio::factory()->create(['activo' => false]);
    config(['vidadent.whatsapp' => '+000 000 00']);

    $this->get(route('portada'))->assertOk()->assertInertia(fn (Pagina $pagina) => $pagina
        ->component('portada')
        ->has('servicios', 1)
        ->where('servicios.0.nombre', 'Limpieza')
        ->where('horario', [
            ['dias' => 'Lunes a viernes', 'horas' => ['08:00 a 12:00', '14:00 a 20:00']],
            ['dias' => 'Sábado', 'horas' => ['08:00 a 12:00']],
        ])
        ->where('whatsapp', 'https://wa.me/00000000'));
});

test('la portada abre sin odontólogo, sin servicios y sin contacto', function () {
    $this->get(route('portada'))->assertOk()->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('servicios', [])
        ->where('horario', [])
        ->where('whatsapp', null));
});
