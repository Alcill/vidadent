<?php

use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use Illuminate\Support\Facades\Notification;

test('llena la agenda sin correos y no duplica', function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    Notification::fake();
    odontologoConHorario();
    Servicio::factory()->create(['duracion_minutos' => 60]);
    app()->detectEnvironment(fn () => 'local');

    $this->artisan('vidadent:datos-demo')->assertSuccessful();
    $citas = Cita::count();
    $this->artisan('vidadent:datos-demo')->assertSuccessful();

    expect($citas)->toBeGreaterThan(50)
        ->and(Cita::count())->toBe($citas)
        ->and(Paciente::whereNot('correo', 'like', '%@example.com')->count())->toBe(0)
        ->and(Cita::selectRaw('paciente_id, count(*) as n')->groupBy('paciente_id')->pluck('n')->max())->toBeLessThanOrEqual(2);
    Notification::assertNothingSent();
});

test('se niega fuera de local', function () {
    odontologoConHorario();
    Servicio::factory()->create();

    $this->artisan('vidadent:datos-demo')->assertFailed();

    expect(Cita::count())->toBe(0);
});
