<?php

use App\Enums\EstadoCita;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Servicio;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

function rechaza(string $regla, Closure $accion): void
{
    expect(fn () => DB::transaction($accion))->toThrow(QueryException::class, $regla);
}

test('la conexión trabaja en UTC', function () {
    expect(DB::selectOne('show timezone')->TimeZone)->toBe('UTC');
});

test('un momento de Bolivia se guarda y se lee como el mismo instante', function () {
    $cita = Cita::factory()->para(odontologoConHorario(), '2027-01-05 23:30')->create();

    expect(DB::scalar("select to_char(inicio at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from citas"))->toBe('2027-01-06 03:30')
        ->and($cita->fresh()->inicio->equalTo(enBolivia('2027-01-05 23:30')))->toBeTrue();
});

test('rechaza servicios inválidos', function (string $regla, array $datos) {
    Servicio::factory()->create(['nombre' => 'Consulta']);

    rechaza($regla, fn () => DB::table('servicios')->insert(['nombre' => 'Otro', 'duracion_minutos' => 30, ...$datos]));
})->with([
    ['servicios_nombre_unico', ['nombre' => 'CONSULTA']],
    ['servicios_nombre_con_texto', ['nombre' => '  ']],
    ['servicios_duracion_valida', ['duracion_minutos' => 0]],
    ['servicios_duracion_valida', ['duracion_minutos' => 45]],
    ['servicios_duracion_valida', ['duracion_minutos' => 270]],
    ['servicios_precio_valido', ['precio' => -1]],
]);

test('rechaza horarios inválidos', function (string $regla, array $datos) {
    $odontologo = odontologoConHorario();

    rechaza($regla, fn () => DB::table('horarios')->insert([
        'odontologo_id' => $odontologo->id, 'dia' => 7, 'desde' => '08:00', 'hasta' => '12:00', ...$datos,
    ]));
})->with([
    ['horarios_dia_valido', ['dia' => 0]],
    ['horarios_dia_valido', ['dia' => 8]],
    ['horarios_orden', ['desde' => '12:00', 'hasta' => '12:00']],
    ['horarios_orden', ['desde' => '13:00']],
    ['horarios_medias_horas', ['desde' => '08:15']],
    ['horarios_medias_horas', ['hasta' => '11:59:30']],
    ['horarios_sin_cruces', ['dia' => 1, 'desde' => '11:30', 'hasta' => '14:00']],
    ['horarios_odontologo_id_foreign', ['odontologo_id' => 999999]],
]);

test('acepta tramos pegados', function () {
    odontologoConHorario()->horarios()->create(['dia' => 1, 'desde' => '12:00', 'hasta' => '14:00']);
})->throwsNoExceptions();

test('rechaza bloqueos y citas con fin antes del inicio', function () {
    $odontologo = odontologoConHorario();

    rechaza('bloqueos_orden', fn () => $odontologo->bloqueos()->create(['inicio' => now(), 'fin' => now()]));
    rechaza('citas_orden', fn () => Cita::factory()->para($odontologo, '2027-01-05 09:00', 0)->create());
});

test('rechaza un estado de cita desconocido', function () {
    $cita = Cita::factory()->para(odontologoConHorario(), '2027-01-05 09:00')->create();

    rechaza('citas_estado_check', fn () => DB::table('citas')->where('id', $cita->id)->update(['estado' => 'perdida']));
});

test('las citas pegadas conviven y los cruces no', function () {
    $odontologo = odontologoConHorario();
    Cita::factory()->para($odontologo, '2027-01-05 09:00', 60)->create();

    Cita::factory()->para($odontologo, '2027-01-05 10:00', 60)->create();
    Cita::factory()->para($odontologo, '2027-01-05 08:30', 30)->create();
    Cita::factory()->para(odontologoConHorario(), '2027-01-05 09:00', 60)->create();

    foreach (['09:00', '09:30', '10:30'] as $hora) {
        rechaza('citas_sin_cruces', fn () => Cita::factory()->para($odontologo, "2027-01-05 {$hora}", 60)->create());
    }
});

test('solo una cita cancelada libera su hora', function (EstadoCita $estado, bool $libera) {
    $odontologo = odontologoConHorario();
    Cita::factory()->para($odontologo, '2027-01-05 09:00')->create(['estado' => $estado]);
    $crear = fn () => Cita::factory()->para($odontologo, '2027-01-05 09:00')->create();

    $libera ? expect($crear())->toBeInstanceOf(Cita::class) : rechaza('citas_sin_cruces', $crear);
})->with([
    [EstadoCita::Cancelada, true],
    [EstadoCita::Reservada, false],
    [EstadoCita::Atendida, false],
    [EstadoCita::NoAsistio, false],
]);

test('reactivar una cancelada sobre otra cita se rechaza', function () {
    $odontologo = odontologoConHorario();
    $cancelada = Cita::factory()->para($odontologo, '2027-01-05 09:00')->create(['estado' => EstadoCita::Cancelada]);
    Cita::factory()->para($odontologo, '2027-01-05 09:00')->create();

    rechaza('citas_sin_cruces', fn () => $cancelada->forceFill(['estado' => EstadoCita::Reservada])->save());
});

test('nada con citas se borra en cascada', function () {
    $cita = Cita::factory()->para(odontologoConHorario(), '2027-01-05 09:00')->create();

    rechaza('citas_paciente_id_foreign', fn () => $cita->paciente->delete());
    rechaza('citas_servicio_id_foreign', fn () => $cita->servicio->delete());
    rechaza('foreign', fn () => $cita->odontologo->delete());
});

test('el historial solo permite agregar', function (Closure $cambio) {
    $cita = Cita::factory()->para(odontologoConHorario(), '2027-01-05 09:00')->create();
    HistorialCita::forceCreate(['cita_id' => $cita->id, 'accion' => 'reservada', 'creado_en' => now()]);

    rechaza('solo permite agregar', $cambio);

    expect(HistorialCita::sole()->accion)->toBe('reservada');
})->with([
    'modificar' => [fn () => DB::table('historial_citas')->update(['accion' => 'otra'])],
    'borrar' => [fn () => DB::table('historial_citas')->delete()],
    'vaciar' => [fn () => DB::statement('truncate historial_citas')],
]);

test('rechaza un tipo de evento desconocido', function () {
    rechaza('eventos_seguridad_tipo_check', fn () => DB::table('eventos_seguridad')->insert(['tipo' => 'otro']));
});

test('el seeder no duplica ni pisa cambios', function () {
    $sinHorario = odontologoConHorario();
    $sinHorario->horarios()->delete();
    $propio = odontologoConHorario();
    $propio->horarios()->where('dia', '>', 1)->delete();

    $this->seed(DatabaseSeeder::class);
    expect(Servicio::orderBy('id')->pluck('duracion_minutos', 'nombre')->all())
        ->toBe(['Consulta' => 30, 'Limpieza' => 30, 'Curación' => 60, 'Extracción' => 60, 'Endodoncia' => 90]);

    Servicio::where('nombre', 'Consulta')->update(['nombre' => 'Consulta general', 'duracion_minutos' => 60]);
    $this->seed(DatabaseSeeder::class);

    expect(Servicio::count())->toBe(5)
        ->and(Servicio::where('nombre', 'Consulta general')->value('duracion_minutos'))->toBe(60)
        ->and($sinHorario->horarios()->count())->toBe(11)
        ->and($propio->horarios()->count())->toBe(2);
});
