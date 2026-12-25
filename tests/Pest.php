<?php

use App\Actions\CargarHorarioInicial;
use App\Models\Odontologo;
use App\Models\User;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\ChannelManager;
use Illuminate\Support\Facades\Notification;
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

function conCorreoCaido(): void
{
    Notification::swap(new ChannelManager(app()));
    config([
        'mail.default' => 'smtp',
        'mail.mailers.smtp.host' => '127.0.0.1',
        'mail.mailers.smtp.port' => 1,
        'vidadent.correo_de_prueba' => '127.0.0.1',
    ]);
}
