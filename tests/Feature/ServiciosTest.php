<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

test('la base de pruebas es PostgreSQL y responde', function () {
    expect(DB::connection()->getDriverName())->toBe('pgsql')
        ->and(DB::scalar('select current_database()'))->toBe('vidadent_pruebas');
});

test('Redis guarda y devuelve un valor', function () {
    Redis::set('prueba', 'vidadent');

    expect(Redis::get('prueba'))->toBe('vidadent');

    Redis::del('prueba');
});
