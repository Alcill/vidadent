<?php

use App\Enums\EstadoCita;
use App\Models\Cita;
use App\Models\HistorialCita;
use App\Models\Paciente;
use App\Models\User;
use App\Notifications\CitaCancelada;
use App\Services\AvisosDeCita;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->user = User::factory()->paciente()->create();
    $this->cita = Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create(['paciente_id' => $this->user->titular->id]);
    Notification::fake();
});

test('cancelar desde la cuenta libera la hora y avisa', function () {
    $this->actingAs($this->user)
        ->post(route('mis-citas.cancelar', $this->cita))
        ->assertRedirect(route('mis-citas'));

    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Cancelada)
        ->and(HistorialCita::sole()->only(['accion', 'user_id']))->toBe(['accion' => 'cancelada', 'user_id' => $this->user->id]);
    Notification::assertSentOnDemandTimes(CitaCancelada::class, 1);

    Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create();
    expect(Cita::count())->toBe(2);
});

test('se puede cancelar hasta 24 horas antes', function (string $ahora, EstadoCita $estado) {
    $this->travelTo(enBolivia($ahora));
    $this->actingAs($this->user)->post(route('mis-citas.cancelar', $this->cita));

    expect($this->cita->refresh()->estado)->toBe($estado);
})->with([
    'a las 24 horas justas' => ['2027-03-07 09:00', EstadoCita::Cancelada],
    'a las 23:59' => ['2027-03-07 09:01', EstadoCita::Reservada],
]);

test('una cita cancelada no se cancela otra vez', function () {
    $this->actingAs($this->user)->post(route('mis-citas.cancelar', $this->cita));
    $this->post(route('mis-citas.cancelar', $this->cita))->assertSessionHas('error', 'Esa cita ya estaba cancelada.');

    expect(HistorialCita::count())->toBe(1);
    Notification::assertSentOnDemandTimes(CitaCancelada::class, 1);
});

test('la cita de otra persona no existe para mí', function () {
    $this->actingAs(User::factory()->paciente()->create())
        ->post(route('mis-citas.cancelar', $this->cita))
        ->assertNotFound();

    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Reservada);
});

test('mis citas separa próximas y anteriores y solo muestra las mías', function () {
    Cita::factory()->para($this->odontologo, '2027-02-01 09:00')->create([
        'paciente_id' => $this->user->titular->id,
        'estado' => EstadoCita::Atendida,
    ]);
    Cita::factory()->para($this->odontologo, '2027-03-09 09:00')->create([
        'paciente_id' => Paciente::factory()->create(['nombre' => 'Nombre Ajeno'])->id,
    ]);

    $this->actingAs($this->user)->get(route('mis-citas'))
        ->assertDontSee('Nombre Ajeno')
        ->assertInertia(fn (Pagina $pagina) => $pagina
            ->has('proximas', 1)
            ->where('proximas.0.id', $this->cita->id)
            ->where('proximas.0.sePuedeCancelar', true)
            ->has('anteriores', 1)
            ->where('anteriores.0.estado', 'atendida'));
});

test('el enlace del correo solo muestra la cita y cancelar pide otro paso', function () {
    $enlace = AvisosDeCita::enlace($this->cita);

    $cancelar = $this->get($enlace)->assertOk()->inertiaProps()['cancelar'];
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Reservada);

    $this->get($cancelar)->assertMethodNotAllowed();
    $this->post($cancelar)->assertRedirect();
    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Cancelada)
        ->and(HistorialCita::sole()->user_id)->toBeNull();
    $this->get($enlace)->assertInertia(fn (Pagina $pagina) => $pagina->where('cita.estado', 'cancelada'));
});

test('el enlace respeta las 24 horas', function () {
    $cancelar = $this->get(AvisosDeCita::enlace($this->cita))->inertiaProps()['cancelar'];
    $this->travelTo(enBolivia('2027-03-07 09:01'));
    $this->post($cancelar)->assertSessionHas('error');

    expect($this->cita->refresh()->estado)->toBe(EstadoCita::Reservada);
});

test('un enlace cambiado, de otra cita o vencido no sirve', function () {
    $enlace = AvisosDeCita::enlace($this->cita);
    $otra = Cita::factory()->para($this->odontologo, '2027-03-09 09:00')->create();

    $this->get($enlace.'0')->assertForbidden();
    $this->get(route('cita.ver', $this->cita))->assertForbidden();
    $this->get(str_replace("/cita/{$this->cita->id}?", "/cita/{$otra->id}?", $enlace))->assertForbidden();
    $this->post(str_replace("/cita/{$this->cita->id}?", "/cita/{$this->cita->id}/cancelar?", $enlace))->assertForbidden();

    $this->travelTo(enBolivia('2027-03-08 09:01'));
    $this->get($enlace)->assertForbidden();
});
