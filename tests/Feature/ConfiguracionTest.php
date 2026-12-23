<?php

use Illuminate\Support\Arr;

test('las fechas se guardan en UTC y se muestran en hora de Bolivia', function () {
    expect(config('app.timezone'))->toBe('UTC')
        ->and(config('vidadent.zona_horaria'))->toBe('America/La_Paz');
});

test('el idioma por defecto es español', function () {
    expect(app()->getLocale())->toBe('es')
        ->and(__('auth.failed'))->toBe('Estas credenciales no coinciden con nuestros registros.');
});

test('los textos en español están completos', function (string $archivo) {
    $claves = fn (string $idioma): array => array_keys(Arr::dot(
        Arr::except(trans($archivo, locale: $idioma), ['custom', 'attributes']),
    ));

    expect($claves('es'))->toEqualCanonicalizing($claves('en'));
})->with(['auth', 'pagination', 'passwords', 'validation']);
