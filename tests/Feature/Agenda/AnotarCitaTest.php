<?php

use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:10'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['duracion_minutos' => 30]);
    $this->actingAs($this->odontologo->user);
});

function anotar(array $cambios = [])
{
    return test()->from(route('agenda'))->post(route('agenda.citas.anotar'), [
        'servicio' => test()->servicio->id,
        'dia' => '2027-03-01',
        'hora' => '10:30',
        ...$cambios,
    ]);
}

test('anota para hoy desde la hora actual', function () {
    $ficha = Paciente::factory()->create();

    $this->getJson(route('agenda.horas', ['servicio' => $this->servicio->id, 'dia' => '2027-03-01']))
        ->assertJsonCount(14, 'dias')
        ->assertJsonPath('dias.0.horas.0', 630);
    anotar(['paciente' => $ficha->id, 'hora' => '10:00'])->assertSessionHasErrors('hora');
    anotar(['paciente' => $ficha->id])->assertSessionHasNoErrors()->assertRedirect(route('agenda', ['dia' => '2027-03-01']));

    expect(Cita::sole()->only(['paciente_id', 'creada_por']))->toBe([
        'paciente_id' => $ficha->id,
        'creada_por' => $this->odontologo->user_id,
    ]);
});

test('no tiene tope de citas', function () {
    $ficha = Paciente::factory()->create();

    foreach (['10:30', '11:00', '11:30'] as $hora) {
        anotar(['paciente' => $ficha->id, 'hora' => $hora])->assertSessionHasNoErrors();
    }

    expect(Cita::count())->toBe(3);
});

test('crea la ficha con nombre y teléfono, sin correo', function () {
    anotar(['nombre' => '  Persona   Nueva ', 'telefono' => '00000001', 'correo' => 'x@example.com'])->assertSessionHasNoErrors();

    expect(Paciente::sole()->only(['nombre', 'telefono', 'correo', 'user_id']))->toBe([
        'nombre' => 'Persona Nueva', 'telefono' => '+59100000001', 'correo' => null, 'user_id' => null,
    ])->and(Cita::count())->toBe(1);
});

test('con un teléfono repetido muestra la ficha y deja crear otra', function () {
    $ficha = Paciente::factory()->create(['nombre' => 'Persona Mayor', 'telefono' => '+59100000001']);
    $hijo = ['nombre' => 'Persona Menor', 'telefono' => '00000001'];

    anotar($hijo)->assertSessionHas('repetidas', [['id' => $ficha->id, 'nombre' => 'Persona Mayor', 'telefono' => '+59100000001']]);
    expect(Cita::count())->toBe(0)->and(Paciente::count())->toBe(1);

    anotar([...$hijo, 'aunque_se_repita' => true])->assertSessionHasNoErrors()->assertSessionMissing('repetidas');
    expect(Cita::sole()->paciente->nombre)->toBe('Persona Menor')->and(Paciente::count())->toBe(2);
});

test('si la hora se ocupó no queda una ficha suelta', function () {
    Cita::factory()->para($this->odontologo, '2027-03-01 10:30')->create();
    $fichas = Paciente::count();

    anotar(['nombre' => 'Persona Nueva', 'telefono' => '00000001'])
        ->assertSessionHasErrors(['hora' => 'Esa hora se acaba de ocupar. Elige otra.']);

    expect(Paciente::count())->toBe($fichas);
});

test('pide datos válidos', function (array $cambios, string $campo) {
    anotar(['nombre' => 'Persona Nueva', 'telefono' => '00000001', ...$cambios])->assertSessionHasErrors($campo);

    expect(Cita::count())->toBe(0);
})->with([
    [['nombre' => ''], 'nombre'],
    [['nombre' => ['x']], 'nombre'],
    [['telefono' => '12'], 'telefono'],
    [['telefono' => ['1']], 'telefono'],
    [['paciente' => 999999], 'paciente'],
    [['servicio' => 999999], 'servicio'],
    [['dia' => 'hoy'], 'dia'],
    [['hora' => ['10:30']], 'hora'],
    [['hora' => '25:00'], 'hora'],
]);
