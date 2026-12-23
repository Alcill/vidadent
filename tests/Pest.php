<?php

use App\Actions\CargarHorarioInicial;
use App\Models\Odontologo;
use App\Models\User;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

pest()->extend(TestCase::class)
    ->use(DatabaseMigrations::class)
    ->in('Concurrencia');

function odontologoConHorario(): Odontologo
{
    $odontologo = User::factory()->odontologo()->create()->odontologo;
    app(CargarHorarioInicial::class)->handle($odontologo);

    return $odontologo;
}

function enBolivia(string $momento): CarbonImmutable
{
    [$fecha, $hora] = explode(' ', $momento);

    return Fecha::dia($fecha)->setTimeFromTimeString($hora);
}
