<?php

use App\Models\Bloqueo;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->actingAs($this->odontologo->user);
    $this->bloquear = fn (string $inicio, string $fin) => Bloqueo::forceCreate([
        'odontologo_id' => $this->odontologo->id,
        'inicio' => enBolivia($inicio),
        'fin' => enBolivia($fin),
    ]);
});

test('el calendario recibe el domingo y los bloqueos de día entero', function (string $ruta) {
    ($this->bloquear)('2027-03-03 00:00', '2027-03-06 00:00');

    $this->get(route($ruta))->assertInertia(fn (Pagina $pagina) => $pagina->where('cerrados', [
        'semana' => [7],
        'rangos' => [['desde' => '2027-03-03', 'hasta' => '2027-03-05']],
    ]));
})->with(['agenda', 'agenda.semana', 'bloqueos']);

test('un día es cerrado solo si no queda nada del horario', function (array $bloqueos, array $rangos) {
    foreach ($bloqueos as [$inicio, $fin]) {
        ($this->bloquear)($inicio, $fin);
    }

    $this->get(route('agenda'))->assertInertia(fn (Pagina $pagina) => $pagina->where('cerrados.rangos', $rangos));
})->with([
    'unas horas' => [[['2027-03-03 08:00', '2027-03-03 12:00']], []],
    'todo el horario' => [[['2027-03-03 08:00', '2027-03-03 20:00']], [['desde' => '2027-03-03', 'hasta' => '2027-03-03']]],
    'dos que se tocan' => [
        [['2027-03-03 08:00', '2027-03-03 14:00'], ['2027-03-03 14:00', '2027-03-03 20:00']],
        [['desde' => '2027-03-03', 'hasta' => '2027-03-03']],
    ],
    'desde la tarde hasta la mañana' => [
        [['2027-03-02 15:00', '2027-03-05 10:00']],
        [['desde' => '2027-03-03', 'hasta' => '2027-03-04']],
    ],
]);

test('las consultas no crecen con los bloqueos', function () {
    $contar = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->get(route('bloqueos'))->assertOk();

        return count(DB::getQueryLog());
    };
    $contar();
    $pocas = $contar();

    foreach (range(1, 9) as $i) {
        ($this->bloquear)("2027-04-0{$i} 00:00", "2027-04-0{$i} 12:00");
    }

    expect($contar())->toBe($pocas);
});

test('una fecha mal escrita dice cómo escribirla', function () {
    $this->post(route('bloqueos.crear'), ['tipo' => 'dia', 'fecha' => '31/02/2027'])
        ->assertSessionHasErrors(['fecha' => 'Escribe la fecha así, 25/12/2026.']);
});
