<?php

use App\Enums\EstadoCita;
use App\Models\Cita;
use App\Models\HistorialCita;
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

test('completa solo lo que falta, con los días vividos', function () {
    $this->travelTo(enBolivia('2027-03-03 10:15'));
    Notification::fake();
    $odontologo = odontologoConHorario();
    Servicio::factory()->create(['duracion_minutos' => 60]);

    foreach (['2027-03-02 09:30', '2027-03-03 08:30', '2027-03-03 17:00'] as $inicio) {
        Cita::factory()->para($odontologo, $inicio)->create();
    }
    $propias = Cita::count();

    app()->detectEnvironment(fn () => 'local');
    $this->artisan('vidadent:datos-demo')->assertSuccessful();

    $pasadas = Cita::whereNull('creada_por')->where('inicio', '<', enBolivia('2027-03-03 00:00')->utc())->pluck('estado')->countBy(fn (EstadoCita $e) => $e->value);
    expect($pasadas->keys()->sort()->values()->all())->toBe(['atendida', 'cancelada', 'no_asistio'])
        ->and($pasadas['atendida'])->toBeGreaterThan($pasadas['cancelada'] + $pasadas['no_asistio'])
        ->and(Cita::where('inicio', '<', enBolivia('2027-02-24 00:00')->utc())->count())->toBe(0)
        ->and(Cita::whereBetween('inicio', [enBolivia('2027-03-03 00:00')->utc(), enBolivia('2027-03-04 00:00')->utc()])->count())->toBeGreaterThan(3)
        ->and(HistorialCita::where('accion', 'reservada')->count())->toBe(Cita::count() - $propias);

    $antes = Cita::count();
    $this->travelTo(enBolivia('2027-03-04 10:15'));
    $this->artisan('vidadent:datos-demo')->assertSuccessful();
    $nuevas = Cita::orderBy('id')->skip($antes)->take(1000)->get();

    expect($nuevas)->not->toBeEmpty()
        ->and($nuevas->every(fn (Cita $cita): bool => $cita->inicio >= enBolivia('2027-05-03 00:00')))->toBeTrue();
    Notification::assertNothingSent();
});

test('se niega fuera de local', function () {
    odontologoConHorario();
    Servicio::factory()->create();

    $this->artisan('vidadent:datos-demo')->assertFailed();

    expect(Cita::count())->toBe(0);
});
