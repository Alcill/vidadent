<?php

use App\Actions\ReservarCita;
use App\Enums\EstadoCita;
use App\Exceptions\HoraOcupada;
use App\Exceptions\ReservaRechazada;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Odontologo;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-01-04 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['duracion_minutos' => 60]);
    $this->cuenta = User::factory()->paciente()->create();
});

function reservar(string $cuando, ?User $autor = null, ?Paciente $paciente = null, ?Servicio $servicio = null, ?Odontologo $odontologo = null): Cita
{
    return app(ReservarCita::class)->handle(
        $paciente ?? test()->cuenta->titular,
        $odontologo ?? test()->odontologo,
        $servicio ?? test()->servicio,
        enBolivia($cuando),
        $autor ?? test()->cuenta,
    );
}

test('reserva, guarda su fin y lo anota en el historial', function () {
    $cita = reservar('2027-01-05 09:00')->fresh();

    expect($cita->fin->equalTo(enBolivia('2027-01-05 10:00')))->toBeTrue()
        ->and($cita->estado)->toBe(EstadoCita::Reservada)
        ->and($cita->creada_por)->toBe($this->cuenta->id);

    $historial = HistorialCita::sole();
    expect($historial)->cita_id->toBe($cita->id)->accion->toBe('reservada')->user_id->toBe($this->cuenta->id)
        ->and($historial->antes)->toBeNull()
        ->and($historial->despues['servicio_id'])->toBe($this->servicio->id);
});

test('rechaza horas que no se ofrecen', function (string $cuando, string $mensaje) {
    expect(fn () => reservar($cuando))->toThrow(ReservaRechazada::class, $mensaje);
    expect(Cita::count())->toBe(0);
})->with([
    'hoy' => ['2027-01-04 15:00', 'Esa fecha no se puede reservar.'],
    'día 61' => ['2027-03-06 09:00', 'Esa fecha no se puede reservar.'],
    'cruza el mediodía' => ['2027-01-05 11:30', 'Esa hora no está disponible.'],
    'fuera de la media hora' => ['2027-01-05 09:10', 'Esa hora no está disponible.'],
    'domingo' => ['2027-01-10 09:00', 'Esa hora no está disponible.'],
]);

test('avisa con claridad si la hora ya se ocupó', function () {
    Cita::factory()->para($this->odontologo, '2027-01-05 09:30')->create();

    expect(fn () => reservar('2027-01-05 09:00'))->toThrow(HoraOcupada::class, 'Esa hora se acaba de ocupar');
});

test('respeta los bloqueos', function () {
    $this->odontologo->bloqueos()->create(['inicio' => enBolivia('2027-01-05 08:00'), 'fin' => enBolivia('2027-01-05 10:00')]);

    expect(fn () => reservar('2027-01-05 09:00'))->toThrow(ReservaRechazada::class, 'Esa hora no está disponible.');
});

test('no reserva un servicio desactivado hace un momento', function () {
    $viejo = $this->servicio->fresh();
    $this->servicio->forceFill(['activo' => false])->save();

    expect(fn () => reservar('2027-01-05 09:00', servicio: $viejo))->toThrow(ReservaRechazada::class, 'Ese servicio ya no está disponible.');
});

test('usa la duración del momento, y cambiarla no toca citas viejas', function () {
    $viejo = $this->servicio->fresh();
    $primera = reservar('2027-01-05 09:00');
    $this->servicio->update(['duracion_minutos' => 90]);

    $segunda = reservar('2027-01-05 14:00', servicio: $viejo);

    expect($primera->fresh()->fin->equalTo(enBolivia('2027-01-05 10:00')))->toBeTrue()
        ->and($segunda->fresh()->fin->equalTo(enBolivia('2027-01-05 15:30')))->toBeTrue();
});

test('el paciente tiene como máximo dos citas pendientes', function () {
    Cita::factory()->para($this->odontologo, '2027-01-04 08:00')->create(['paciente_id' => $this->cuenta->titular->id]);
    Cita::factory()->para($this->odontologo, '2027-01-06 08:00')->create([
        'paciente_id' => $this->cuenta->titular->id, 'estado' => EstadoCita::Cancelada,
    ]);
    reservar('2027-01-05 09:00');
    reservar('2027-01-06 09:00');

    expect(fn () => reservar('2027-01-07 09:00'))->toThrow(ReservaRechazada::class, 'Ya tienes 2 citas pendientes.');
});

test('el tope y la anticipación no valen para el odontólogo', function () {
    $autor = $this->odontologo->user;

    foreach (['2027-01-04 10:00', '2027-01-05 09:00', '2027-06-07 09:00'] as $cuando) {
        reservar($cuando, $autor);
    }

    expect(Cita::count())->toBe(3);
    expect(fn () => reservar('2027-01-04 09:00', $autor))->toThrow(ReservaRechazada::class);
});

test('nadie reserva por otra cuenta ni en otra agenda', function () {
    $otra = User::factory()->paciente()->create();
    $colega = odontologoConHorario();
    $admin = User::factory()->administrador()->create();

    expect(fn () => reservar('2027-01-05 09:00', $otra))->toThrow(AuthorizationException::class)
        ->and(fn () => reservar('2027-01-05 09:00', $colega->user))->toThrow(AuthorizationException::class)
        ->and(fn () => reservar('2027-01-05 09:00', $admin))->toThrow(AuthorizationException::class);

    expect(Cita::count())->toBe(0);
});

test('si falla el historial, no queda la cita', function () {
    HistorialCita::creating(fn () => throw new RuntimeException('falla de prueba'));

    expect(fn () => reservar('2027-01-05 09:00'))->toThrow(RuntimeException::class);
    expect(DB::table('citas')->count())->toBe(0);
});
