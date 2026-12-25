<?php

use App\Models\Servicio;
use Illuminate\Support\Arr;
use Inertia\Testing\AssertableInertia as Pagina;

test('las fechas se guardan en UTC y se muestran en hora de Bolivia', function () {
    expect(config('app.timezone'))->toBe('UTC')
        ->and(config('vidadent.zona_horaria'))->toBe('America/La_Paz');
});

test('el historial del navegador va cifrado, salvo que se apague para la demo', function () {
    odontologoConHorario();
    Servicio::factory()->create();

    $this->get(route('reservar'))->assertInertia(fn (Pagina $pagina) => $pagina->component('reservar'));
    expect($this->get(route('reservar'))->viewData('page')['encryptHistory'])->toBeTrue();

    config(['vidadent.cifrar_historial' => false]);
    expect($this->get(route('reservar'))->viewData('page'))->not->toHaveKey('encryptHistory', true);
});

test('el idioma por defecto es español', function () {
    expect(app()->getLocale())->toBe('es')
        ->and(__('auth.failed'))->toBe('El correo o la contraseña no son correctos.');
});

test('los textos en español están completos', function (string $archivo) {
    $claves = fn (string $idioma): array => array_keys(Arr::dot(
        Arr::except(trans($archivo, locale: $idioma), ['custom', 'attributes']),
    ));

    expect($claves('es'))->toEqualCanonicalizing($claves('en'));
})->with(['auth', 'pagination', 'passwords', 'validation']);
