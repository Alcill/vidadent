<?php

use App\Models\Cita;
use App\Models\Servicio;
use App\Models\User;

beforeEach(function () {
    $this->odontologo = odontologoConHorario();
    $this->actingAs($this->odontologo->user);
});

test('crea, edita, desactiva y activa un servicio', function () {
    $this->post(route('servicios.crear'), ['nombre' => '  Blanqueamiento   dental ', 'duracion_minutos' => 60, 'precio' => '250,50'])
        ->assertSessionHasNoErrors()->assertRedirect(route('servicios'));

    $servicio = Servicio::sole();
    expect($servicio)->nombre->toBe('Blanqueamiento dental')->precio->toBe('250.50')->activo->toBeTrue();

    $this->put(route('servicios.guardar', $servicio), ['nombre' => 'BLANQUEAMIENTO dental', 'duracion_minutos' => 90, 'precio' => ''])
        ->assertSessionHasNoErrors();
    expect($servicio->fresh())->nombre->toBe('BLANQUEAMIENTO dental')->duracion_minutos->toBe(90)->precio->toBeNull();

    $this->post(route('servicios.desactivar', $servicio))->assertSessionHas('status');
    expect($servicio->fresh()->activo)->toBeFalse();
    $this->post(route('servicios.activar', $servicio));
    expect($servicio->fresh()->activo)->toBeTrue();
});

test('acepta un precio de cero', function () {
    $this->post(route('servicios.crear'), ['nombre' => 'Control', 'duracion_minutos' => 30, 'precio' => '0']);

    expect(Servicio::sole()->precio)->toBe('0.00');
});

test('rechaza datos inválidos', function (array $cambio, string $campo) {
    Servicio::factory()->create(['nombre' => 'Curación']);

    $this->post(route('servicios.crear'), ['nombre' => 'Otro', 'duracion_minutos' => 30, ...$cambio])->assertSessionHasErrors($campo);

    expect(Servicio::count())->toBe(1);
})->with([
    [['nombre' => 'CURACIÓN'], 'nombre'],
    [['nombre' => ' '], 'nombre'],
    [['nombre' => ['x']], 'nombre'],
    [['duracion_minutos' => 45], 'duracion_minutos'],
    [['duracion_minutos' => 270], 'duracion_minutos'],
    [['precio' => '-1'], 'precio'],
    [['precio' => '1.234,50'], 'precio'],
]);

test('cambiar la duración no toca las citas reservadas', function () {
    $cita = Cita::factory()->para($this->odontologo, '2027-01-05 09:00')->create();

    $this->put(route('servicios.guardar', $cita->servicio), ['nombre' => 'Otro', 'duracion_minutos' => 120])->assertSessionHasNoErrors();

    expect($cita->fresh()->fin->equalTo($cita->fin))->toBeTrue();
});

test('la duración se guarda sola, sin recargar la pantalla', function () {
    $servicio = Servicio::factory()->create(['nombre' => 'Curación', 'precio' => '80.00', 'duracion_minutos' => 30]);
    $otro = Servicio::factory()->create(['nombre' => 'Limpieza']);
    $datos = ['nombre' => 'Curación', 'precio' => '80.00', 'duracion_minutos' => 60];

    $this->putJson(route('servicios.guardar', $servicio), $datos)->assertNoContent();
    expect($servicio->fresh())->duracion_minutos->toBe(60)->precio->toBe('80.00');

    foreach ([0, 45, 270] as $minutos) {
        $this->putJson(route('servicios.guardar', $servicio), [...$datos, 'duracion_minutos' => $minutos])
            ->assertUnprocessable()->assertJsonValidationErrors('duracion_minutos');
    }
    $this->putJson(route('servicios.guardar', $otro), $datos)->assertUnprocessable()->assertJsonValidationErrors('nombre');
    expect($servicio->fresh()->duracion_minutos)->toBe(60);
});

test('un servicio no se borra', function () {
    $this->delete('/servicios/'.Servicio::factory()->create()->id)->assertMethodNotAllowed();
});

test('el paciente y el administrador reciben 403', function (string $rol) {
    $servicio = Servicio::factory()->create(['nombre' => 'Consulta']);
    $fabrica = $rol === 'administrador' ? User::factory()->administrador()->withTwoFactor() : User::factory()->paciente();
    $datos = ['nombre' => 'Otro', 'duracion_minutos' => 30];
    $this->actingAs($fabrica->create());

    $this->get(route('servicios'))->assertForbidden();
    $this->post(route('servicios.crear'), $datos)->assertForbidden();
    $this->put(route('servicios.guardar', $servicio), $datos)->assertForbidden();
    $this->post(route('servicios.desactivar', $servicio))->assertForbidden();
    $this->post(route('servicios.activar', $servicio))->assertForbidden();

    expect(Servicio::sole())->nombre->toBe('Consulta')->activo->toBeTrue();
})->with(['paciente', 'administrador']);
