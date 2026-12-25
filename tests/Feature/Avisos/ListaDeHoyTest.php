<?php

use App\Enums\EstadoAviso;
use App\Enums\EstadoCita;
use App\Enums\TipoAviso;
use App\Exceptions\AvisoFallido;
use App\Jobs\EnviarAviso;
use App\Models\Aviso;
use App\Models\Bloqueo;
use App\Models\Cita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Notifications\ListaDeHoy;
use App\Services\CarteroDeAvisos;
use App\Services\ListaDelDia;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 07:00'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['nombre' => 'Limpieza']);
    Notification::fake();
});

function citaA(string $hora, array $datos = []): Cita
{
    return Cita::factory()->para(test()->odontologo, "2027-03-01 {$hora}")->create(['servicio_id' => test()->servicio->id, ...$datos]);
}

function correoDeLaLista(): string
{
    $lista = app(ListaDelDia::class)->correo(test()->odontologo);

    return (string) $lista->toMail(new AnonymousNotifiable)->render();
}

test('sale entre las 7 y las 12, hora de Bolivia', function (string $hora, int $veces) {
    citaA('17:00');
    $this->travelTo(enBolivia("2027-03-01 {$hora}"));

    $this->artisan('vidadent:lista-de-hoy')->assertSuccessful();

    Notification::assertSentOnDemandTimes(ListaDeHoy::class, $veces);
})->with([
    'a las 6:59' => ['06:59', 0],
    'a las 7:00' => ['07:00', 1],
    'al prender a las 9:00' => ['09:00', 1],
    'a las 12:00' => ['12:00', 1],
    'a las 12:01' => ['12:01', 0],
]);

test('sale una vez por día y otra al día siguiente', function () {
    citaA('17:00');
    Cita::factory()->para($this->odontologo, '2027-03-02 09:00')->create();

    foreach (['2027-03-01 07:00', '2027-03-01 07:01', '2027-03-01 11:00', '2027-03-02 07:00', '2027-03-02 07:01'] as $momento) {
        $this->travelTo(enBolivia($momento));
        $this->artisan('vidadent:lista-de-hoy');
    }

    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 2);
    expect(Aviso::pluck('estado')->all())->toBe([EstadoAviso::Enviado, EstadoAviso::Enviado])
        ->and(Aviso::first()->enviado_en->equalTo(enBolivia('2027-03-01 07:00')))->toBeTrue();
});

test('sin citas firmes no sale en todo el día', function (Closure $preparar) {
    $preparar();
    $this->artisan('vidadent:lista-de-hoy');

    $this->travelTo(enBolivia('2027-03-01 08:00'));
    citaA('17:00');
    $this->artisan('vidadent:lista-de-hoy');

    Notification::assertNothingSent();
    expect(Aviso::count())->toBe(0);
})->with([
    'sin citas' => [fn () => null],
    'solo canceladas' => [fn () => citaA('09:00', ['estado' => EstadoCita::Cancelada])],
    'solo de otros días' => [fn () => Cita::factory()->para(test()->odontologo, '2027-03-02 09:00')->create()],
]);

test('se arma al enviarla, con lo cancelado un minuto antes', function () {
    Queue::fake();
    $cancelada = citaA('09:00', ['paciente_id' => Paciente::factory()->create(['nombre' => 'Persona Cancelada'])->id]);
    citaA('10:00');
    $this->artisan('vidadent:lista-de-hoy');
    $aviso = Aviso::sole();
    Queue::assertPushed(EnviarAviso::class, fn (EnviarAviso $job): bool => $job->aviso === $aviso->id);

    $cancelada->forceFill(['estado' => EstadoCita::Cancelada])->save();
    $this->travel(1)->minutes();
    app(CarteroDeAvisos::class)->enviar($aviso->id);

    Notification::assertSentOnDemand(ListaDeHoy::class, fn (ListaDeHoy $lista): bool => $lista->citas->count() === 1
        && $lista->toMail(new AnonymousNotifiable)->subject === 'Hoy tienes 1 cita, a las 10:00');
});

test('si se cancela la única cita antes de enviar, no sale', function () {
    Queue::fake();
    $cita = citaA('09:00');
    $this->artisan('vidadent:lista-de-hoy');
    $cita->forceFill(['estado' => EstadoCita::Cancelada])->save();

    expect(app(CarteroDeAvisos::class)->enviar(Aviso::sole()->id))->toBeFalse()
        ->and(Aviso::count())->toBe(0);
    Notification::assertNothingSent();
});

test('si la cola vuelve después de las 12, ya no sale', function (string $momento) {
    Queue::fake();
    citaA('17:00');
    $this->artisan('vidadent:lista-de-hoy');
    $this->travelTo(enBolivia($momento));

    expect(app(CarteroDeAvisos::class)->enviar(Aviso::sole()->id))->toBeFalse()
        ->and(Aviso::sole()->estado)->toBe(EstadoAviso::Fallido)
        ->and(Aviso::sole()->error)->toContain('No salió a tiempo');
    Notification::assertNothingSent();
})->with(['2027-03-01 12:01', '2027-03-02 07:00']);

test('un aviso enviado no sale otra vez', function () {
    citaA('17:00');
    $this->artisan('vidadent:lista-de-hoy');

    expect(app(CarteroDeAvisos::class)->enviar(Aviso::sole()->id))->toBeFalse();
    Notification::assertSentOnDemandTimes(ListaDeHoy::class, 1);
});

test('llega al correo de avisos con las citas en orden', function () {
    $this->odontologo->forceFill(['correo_avisos' => 'avisos@example.com'])->save();
    citaA('15:00', ['paciente_id' => Paciente::factory()->create(['nombre' => 'Persona Tarde'])->id]);
    citaA('09:00', ['paciente_id' => Paciente::factory()->create(['nombre' => 'Marisol Prueba', 'telefono' => '+59100000007'])->id]);
    $this->artisan('vidadent:lista-de-hoy');

    Notification::assertSentOnDemand(ListaDeHoy::class, function (ListaDeHoy $lista, array $canales, AnonymousNotifiable $destino): bool {
        $asunto = $lista->toMail($destino)->subject;

        return $destino->routes['mail'] === 'avisos@example.com' && $asunto === 'Hoy tienes 2 citas, la primera a las 09:00';
    });

    $html = correoDeLaLista();
    $mensaje = rawurlencode('Hola, Marisol. Te recordamos tu cita de hoy a las 09:00 en el consultorio Vidadent.');
    expect(strpos($html, 'Marisol Prueba'))->toBeLessThan(strpos($html, 'Persona Tarde'))
        ->and($html)->toContain('Limpieza')->toContain('00000007')->toContain(route('agenda'))
        ->toContain("https://wa.me/59100000007?text={$mensaje}")
        ->not->toContain('por resolver');
});

test('quien ya pasó sigue en la lista, sin recordatorio', function () {
    $this->travelTo(enBolivia('2027-03-01 11:00'));
    citaA('09:00', ['estado' => EstadoCita::Atendida]);
    citaA('10:00');
    citaA('17:00');

    expect(substr_count(correoDeLaLista(), 'class="lista-whatsapp"'))->toBe(1)
        ->and(substr_count(correoDeLaLista(), 'class="lista-hora"'))->toBe(3);
});

test('dice si hay citas por resolver', function () {
    citaA('09:00');
    $bloqueo = new Bloqueo(['inicio' => enBolivia('2027-03-01 08:00'), 'fin' => enBolivia('2027-03-01 10:00')]);
    $this->odontologo->bloqueos()->save($bloqueo);

    expect(correoDeLaLista())->toContain('Tienes 1 cita por resolver.');
});

test('un nombre con HTML o Markdown se lee tal cual', function (string $nombre) {
    citaA('09:00', ['paciente_id' => Paciente::factory()->create(['nombre' => $nombre])->id]);
    citaA('10:00', ['paciente_id' => Paciente::factory()->create(['nombre' => 'Persona Siguiente'])->id]);

    $correo = app(ListaDelDia::class)->correo($this->odontologo)->toMail(new AnonymousNotifiable);
    $documento = new DOMDocument;
    @$documento->loadHTML('<?xml encoding="UTF-8">'.$correo->render());
    $celdas = (new DOMXPath($documento))->query('//div[@class="lista-paciente"]');

    expect($celdas->length)->toBe(2)
        ->and($celdas->item(0)->textContent)->toBe($nombre)
        ->and($celdas->item(1)->textContent)->toBe('Persona Siguiente')
        ->and($documento->getElementsByTagName('script')->length)->toBe(0)
        ->and($documento->getElementsByTagName('img')->length)->toBe(0);
})->with([
    '</td></tr></table><script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '**Ana** [aquí](http://ejemplo.test) `x`',
    "Ana \\ O'Brien & \"Hija\"",
]);

test('las consultas no crecen con las citas', function () {
    $contar = function (): int {
        $this->odontologo->refresh();
        DB::flushQueryLog();
        DB::enableQueryLog();
        correoDeLaLista();

        return count(DB::getQueryLog());
    };

    citaA('08:00');
    $contar();
    $una = $contar();

    foreach (range(9, 11) as $hora) {
        citaA("{$hora}:00");
        citaA("{$hora}:30");
    }

    expect($contar())->toBe($una);
});

test('con el servidor caído queda fallida y se reintenta', function () {
    Queue::fake();
    citaA('17:00', ['paciente_id' => Paciente::factory()->create(['nombre' => 'Persona Secreta'])->id]);
    $this->artisan('vidadent:lista-de-hoy');
    $aviso = Aviso::sole();
    conCorreoCaido();

    expect(fn () => app(CarteroDeAvisos::class)->enviar($aviso->id))->toThrow(AvisoFallido::class)
        ->and($aviso->refresh()->only(['estado', 'intentos', 'enviado_en']))->toBe(['estado' => EstadoAviso::Fallido, 'intentos' => 1, 'enviado_en' => null])
        ->and($aviso->error)->toBe('El servidor de correo no es el correcto. Revisa MAIL_HOST y MAIL_PORT.')
        ->and($aviso->toJson())->not->toContain('Persona Secreta')->not->toContain('example.com');

    config(['mail.default' => 'array']);
    expect(app(CarteroDeAvisos::class)->enviar($aviso->id))->toBeTrue()
        ->and($aviso->refresh()->only(['estado', 'intentos', 'error']))->toBe(['estado' => EstadoAviso::Enviado, 'intentos' => 2, 'error' => null]);
});

test('reintenta tres veces con espera creciente', function () {
    $job = new EnviarAviso(1);

    expect($job->tries)->toBe(4)->and($job->backoff())->toBe([60, 300, 900]);
});

test('el comando borra solo los avisos de más de 180 días', function () {
    foreach ([181, 179, 0] as $dias) {
        Aviso::forceCreate([
            'odontologo_id' => $this->odontologo->id, 'tipo' => TipoAviso::Lista,
            'clave' => "lista:{$dias}", 'creado_en' => now()->subDays($dias),
        ]);
    }

    $this->artisan('vidadent:borrar-avisos')->assertSuccessful();

    expect(Aviso::count())->toBe(2);
});
