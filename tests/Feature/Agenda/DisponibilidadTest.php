<?php

use App\Enums\EstadoCita;
use App\Enums\EstadoDia;
use App\Enums\ModoReserva;
use App\Models\Cita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Services\DiaDisponible;
use App\Services\Disponibilidad;
use App\Support\Fecha;
use Illuminate\Support\Facades\DB;

const LUNES = '2027-01-11';
const SABADO = '2027-01-16';
const DOMINGO = '2027-01-17';

beforeEach(fn () => $this->travelTo(enBolivia('2027-01-04 10:00')));

function dia(Odontologo $odontologo, int $minutos, string $fecha, ModoReserva $modo = ModoReserva::Paciente): DiaDisponible
{
    $servicio = Servicio::factory()->make(['duracion_minutos' => $minutos]);

    return app(Disponibilidad::class)->calcular($odontologo, $servicio, $fecha, $fecha, $modo)[0];
}

function horasDe(DiaDisponible $dia): array
{
    return array_map(Fecha::hora(...), $dia->inicios);
}

test('las horas caben enteras en su tramo y no cruzan el mediodía', function (int $minutos, int $cantidad, string $ultimaManana, string $ultimaTarde) {
    $horas = horasDe(dia(odontologoConHorario(), $minutos, LUNES));
    $manana = array_filter($horas, fn ($hora) => $hora < '13:00');

    expect($horas)->toHaveCount($cantidad)
        ->and($horas[0])->toBe('08:00')
        ->and(end($manana))->toBe($ultimaManana)
        ->and($horas[count($manana)])->toBe('14:00')
        ->and(end($horas))->toBe($ultimaTarde);
})->with([
    [30, 20, '11:30', '19:30'],
    [60, 18, '11:00', '19:00'],
    [90, 16, '10:30', '18:30'],
]);

test('dos tramos pegados no se juntan', function () {
    $odontologo = odontologoConHorario();
    $odontologo->horarios()->create(['dia' => 1, 'desde' => '12:00', 'hasta' => '14:00']);

    expect(horasDe(dia($odontologo, 60, LUNES)))->not->toContain('11:30', '13:30')->toContain('11:00', '12:00');
});

test('sábado atiende en la mañana y domingo está cerrado', function () {
    $odontologo = odontologoConHorario();

    expect(horasDe(dia($odontologo, 60, SABADO)))->toBe(['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00'])
        ->and(dia($odontologo, 60, DOMINGO))->estado->toBe(EstadoDia::Cerrado)->inicios->toBeEmpty();
});

test('un bloqueo parcial quita solo sus horas', function () {
    $odontologo = odontologoConHorario();
    $odontologo->bloqueos()->create(['inicio' => enBolivia(SABADO.' 09:00'), 'fin' => enBolivia(SABADO.' 10:00')]);

    $dia = dia($odontologo, 60, SABADO);

    expect(horasDe($dia))->toBe(['08:00', '10:00', '10:30', '11:00'])
        ->and($dia->porcentajeOcupado)->toBe(0);
});

test('los inicios siguen de 30 en 30 aunque el bloqueo termine a otra hora', function () {
    $odontologo = odontologoConHorario();
    $odontologo->bloqueos()->create(['inicio' => enBolivia(SABADO.' 07:00'), 'fin' => enBolivia(SABADO.' 10:10')]);

    expect(horasDe(dia($odontologo, 30, SABADO)))->toBe(['10:30', '11:00', '11:30']);
});

test('un bloqueo que cubre todo el horario cierra el día', function () {
    $odontologo = odontologoConHorario();
    $odontologo->bloqueos()->create(['inicio' => enBolivia(LUNES.' 08:00'), 'fin' => enBolivia(LUNES.' 12:00')]);
    expect(dia($odontologo, 30, LUNES)->estado)->toBe(EstadoDia::Libre);

    $odontologo->bloqueos()->create(['inicio' => enBolivia(LUNES.' 14:00'), 'fin' => enBolivia(LUNES.' 20:00')]);
    expect(dia($odontologo, 30, LUNES)->estado)->toBe(EstadoDia::Cerrado);
});

test('un día lleno queda completo y una cancelada lo libera', function () {
    $odontologo = odontologoConHorario();
    $cita = Cita::factory()->para($odontologo, SABADO.' 08:00', 240)->create();

    expect(dia($odontologo, 30, SABADO))
        ->estado->toBe(EstadoDia::Completo)
        ->porcentajeOcupado->toBe(100);

    $cita->forceFill(['estado' => EstadoCita::Cancelada])->save();

    expect(dia($odontologo, 30, SABADO))
        ->estado->toBe(EstadoDia::Libre)
        ->porcentajeOcupado->toBe(0);
});

test('un hueco de 30 minutos sirve para una consulta y no para una endodoncia', function () {
    $odontologo = odontologoConHorario();
    Cita::factory()->para($odontologo, SABADO.' 08:00', 90)->create();
    Cita::factory()->para($odontologo, SABADO.' 10:00', 120)->create();

    $consulta = dia($odontologo, 30, SABADO);

    expect($consulta->estado)->toBe(EstadoDia::Libre)
        ->and(horasDe($consulta))->toBe(['09:30'])
        ->and($consulta->porcentajeOcupado)->toBe(87)
        ->and(dia($odontologo, 90, SABADO)->estado)->toBe(EstadoDia::Completo);
});

test('una cita de otro odontólogo no ocupa', function () {
    Cita::factory()->para(odontologoConHorario(), SABADO.' 08:00', 240)->create();

    expect(dia(odontologoConHorario(), 30, SABADO)->porcentajeOcupado)->toBe(0);
});

test('el día cambia a la medianoche de Bolivia', function (string $ahora, string $hoy, string $manana) {
    $this->travelTo(enBolivia($ahora));
    $odontologo = odontologoConHorario();

    expect(dia($odontologo, 30, $hoy)->estado)->toBe(EstadoDia::FueraDeRango)
        ->and(dia($odontologo, 30, $manana)->estado)->toBe(EstadoDia::Libre);
})->with([
    ['2027-01-04 23:30', '2027-01-04', '2027-01-05'],
    ['2027-01-05 00:30', '2027-01-05', '2027-01-06'],
    ['2027-01-04 19:59', '2027-01-04', '2027-01-05'],
    ['2027-01-04 20:01', '2027-01-04', '2027-01-05'],
]);

test('una cita de noche cuenta en su día de Bolivia', function () {
    $odontologo = odontologoConHorario();
    $odontologo->horarios()->create(['dia' => 1, 'desde' => '20:00', 'hasta' => '23:30']);
    Cita::factory()->para($odontologo, LUNES.' 21:00', 60)->create();

    expect(horasDe(dia($odontologo, 30, LUNES)))->toContain('20:30', '22:00')->not->toContain('21:00', '21:30');
});

test('el paciente reserva desde mañana y hasta 60 días', function (int $dias, EstadoDia $estado) {
    $odontologo = odontologoConHorario();
    $odontologo->horarios()->create(['dia' => 7, 'desde' => '08:00', 'hasta' => '12:00']);

    expect(dia($odontologo, 30, Fecha::hoy()->addDays($dias)->toDateString())->estado)->toBe($estado);
})->with([
    'ayer' => [-1, EstadoDia::FueraDeRango],
    'hoy' => [0, EstadoDia::FueraDeRango],
    'día 1' => [1, EstadoDia::Libre],
    'día 60' => [60, EstadoDia::Libre],
    'día 61' => [61, EstadoDia::FueraDeRango],
]);

test('el odontólogo ve hoy desde la hora actual y sin tope', function () {
    $odontologo = odontologoConHorario();
    $modo = ModoReserva::Odontologo;

    expect(horasDe(dia($odontologo, 30, '2027-01-04', $modo)))->toContain('10:00')->not->toContain('09:30')
        ->and(dia($odontologo, 30, '2027-01-03', $modo)->estado)->toBe(EstadoDia::FueraDeRango)
        ->and(dia($odontologo, 30, '2027-06-07', $modo)->estado)->toBe(EstadoDia::Libre);

    $this->travelTo(enBolivia('2027-01-04 10:01'));
    expect(horasDe(dia($odontologo, 30, '2027-01-04', $modo))[0])->toBe('10:30');

    $this->travelTo(enBolivia('2027-01-04 19:45'));
    expect(dia($odontologo, 30, '2027-01-04', $modo)->estado)->toBe(EstadoDia::Completo);
});

test('un servicio inactivo no ofrece horas', function () {
    $servicio = Servicio::factory()->create(['activo' => false]);

    [$dia] = app(Disponibilidad::class)->calcular(odontologoConHorario(), $servicio, LUNES, LUNES, ModoReserva::Paciente);

    expect($dia->inicios)->toBeEmpty()->and($dia->estado)->toBe(EstadoDia::Completo);
});

test('un mes usa las mismas consultas con 10 y con 1.000 citas', function () {
    $odontologo = odontologoConHorario();
    $servicio = Servicio::factory()->create();
    $paciente = Paciente::factory()->create();
    $contar = function () use ($odontologo, $servicio): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $dias = app(Disponibilidad::class)->calcular($odontologo, $servicio, '2027-02-01', '2027-02-28', ModoReserva::Paciente);
        DB::disableQueryLog();
        expect($dias)->toHaveCount(28);

        return count(DB::getQueryLog());
    };
    $crear = fn (int $desde, int $hasta) => DB::table('citas')->insert(array_map(fn (int $i): array => [
        'paciente_id' => $paciente->id,
        'odontologo_id' => $odontologo->id,
        'servicio_id' => $servicio->id,
        'creada_por' => $odontologo->user_id,
        'estado' => 'reservada',
        'inicio' => enBolivia('2027-02-01 00:00')->addMinutes(30 * $i)->utc(),
        'fin' => enBolivia('2027-02-01 00:00')->addMinutes(30 * $i + 30)->utc(),
    ], range($desde, $hasta)));

    $crear(1, 10);
    $conDiez = $contar();
    $crear(11, 1000);

    expect(Cita::count())->toBe(1000)->and($contar())->toBe($conDiez)->toBe(3);
});
