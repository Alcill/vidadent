<?php

use App\Enums\EstadoCita;
use App\Enums\TipoEvento;
use App\Models\Cita;
use App\Models\EventoSeguridad;
use App\Models\HistorialCita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Notifications\CitaConfirmada;
use App\Notifications\CodigoParaReservar;
use App\Services\CodigoDeReserva;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['nombre' => 'Limpieza', 'duracion_minutos' => 30]);
    $this->eleccion = ['servicio' => $this->servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00'];
    Notification::fake();
});

function datosDeInvitado(array $cambios = []): array
{
    return ['nombre' => 'Persona de Prueba', 'telefono' => '00000001', 'correo' => 'persona@example.com', ...$cambios];
}

function pedirCodigo(array $cambios = []): string
{
    test()->post(route('reservar.datos', test()->eleccion), datosDeInvitado($cambios))
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('reservar', [...test()->eleccion, 'paso' => 'codigo']));

    return ultimoCodigo();
}

function ultimoCodigo(): string
{
    $codigo = '';
    Notification::assertSentOnDemand(CodigoParaReservar::class, function (CodigoParaReservar $aviso) use (&$codigo): bool {
        $codigo = $aviso->codigo;

        return true;
    });

    return $codigo;
}

function probarCodigo(string $codigo)
{
    return test()->from(route('reservar', [...test()->eleccion, 'paso' => 'codigo']))
        ->post(route('reservar.codigo', test()->eleccion), ['codigo' => $codigo]);
}

function otroCodigo(string $codigo): string
{
    return $codigo === '111111' ? '222222' : '111111';
}

test('la reserva completa sin cuenta', function () {
    $codigo = pedirCodigo(['correo' => ' Persona@Example.com ', 'nombre' => ' Persona  de Prueba ']);

    expect($codigo)->toMatch('/^\d{6}$/')->and(Paciente::count())->toBe(0);

    probarCodigo($codigo)->assertRedirect(route('reservar.lista'));

    $cita = Cita::sole();
    expect($cita->creada_por)->toBeNull()
        ->and($cita->inicio->equalTo(enBolivia('2027-03-08 09:00')))->toBeTrue()
        ->and($cita->estado)->toBe(EstadoCita::Reservada)
        ->and($cita->paciente->only(['nombre', 'telefono', 'correo', 'user_id']))->toBe([
            'nombre' => 'Persona de Prueba',
            'telefono' => '+59100000001',
            'correo' => 'persona@example.com',
            'user_id' => null,
        ])
        ->and(HistorialCita::sole()->user_id)->toBeNull();

    Notification::assertSentOnDemand(
        CitaConfirmada::class,
        fn ($aviso, $canales, $destino) => $destino->routes['mail'] === 'persona@example.com',
    );

    $this->get(route('reservar.lista'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->component('reserva-lista')
        ->where('cita.servicio', 'Limpieza')
        ->where('cita.hora', '09:00')
        ->where('tieneCuenta', false)
        ->where('datos.correo', 'persona@example.com')
        ->where('whatsapp', null));
});

test('los datos personales no van en la dirección', function () {
    $respuesta = $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado());

    expect(urldecode($respuesta->headers->get('Location')))
        ->not->toContain('persona@example.com')
        ->not->toContain('Persona')
        ->not->toContain('00000001');
});

test('el código se guarda resumido', function () {
    $codigo = pedirCodigo();
    $guardado = Cache::get('codigo-reserva:'.session('reserva.token'));

    expect(json_encode($guardado))->not->toContain($codigo)
        ->and($guardado['intentos'])->toBe(0);
});

test('un código equivocado resta intentos y el quinto lo anula', function () {
    $codigo = pedirCodigo();
    $malo = otroCodigo($codigo);

    foreach ([4, 3, 2] as $quedan) {
        probarCodigo($malo)->assertSessionHasErrors(['codigo' => "Ese código no es. Te quedan {$quedan} intentos."]);
    }

    probarCodigo($malo)->assertSessionHasErrors(['codigo' => 'Ese código no es. Te queda 1 intento.']);
    probarCodigo($malo)->assertSessionHasErrors(['codigo' => 'Ese código no es, y ya no quedan intentos. Pide uno nuevo.']);
    probarCodigo($codigo)->assertSessionHasErrors(['codigo' => 'Ese código ya no sirve. Pide uno nuevo.']);

    $evento = EventoSeguridad::sole();
    expect(Cita::count())->toBe(0)
        ->and($evento->tipo)->toBe(TipoEvento::LimiteCodigos)
        ->and(json_encode($evento->getAttributes()))->not->toContain('example.com');
});

test('los intentos no alargan la vida del código', function () {
    $codigo = pedirCodigo();
    $this->travel(9)->minutes();
    probarCodigo(otroCodigo($codigo));
    $this->travel(61)->seconds();

    probarCodigo($codigo)->assertSessionHasErrors(['codigo' => 'Ese código ya no sirve. Pide uno nuevo.']);
});

test('un código vence a los 10 minutos', function (int $segundos, int $citas) {
    $codigo = pedirCodigo();
    $this->travel($segundos)->seconds();
    probarCodigo($codigo);

    expect(Cita::count())->toBe($citas);
})->with([[599, 1], [601, 0]]);

test('un código sirve una sola vez', function () {
    $codigo = pedirCodigo();
    $token = session('reserva.token');
    probarCodigo($codigo);

    expect(fn () => app(CodigoDeReserva::class)->comprobar($token, 'persona@example.com', $codigo))
        ->toThrow('Ese código ya no sirve. Pide uno nuevo.');
});

test('el código de otra sesión no sirve', function () {
    $codigo = pedirCodigo();
    $this->flushSession();
    $this->withSession(['reserva' => ['token' => str_repeat('x', 40), 'datos' => datosDeInvitado(['telefono' => '+59100000001'])]]);

    probarCodigo($codigo)->assertSessionHasErrors('codigo');
    expect(Cita::count())->toBe(0);
});

test('cambiar el correo anula el código', function () {
    $codigo = pedirCodigo();
    pedirCodigo(['correo' => 'otra@example.com']);
    $nuevo = Cache::get('codigo-reserva:'.session('reserva.token'));

    expect($nuevo['correo'])->toBe('otra@example.com');

    if ($nuevo['huella'] !== hash_hmac('sha256', session('reserva.token')."|otra@example.com|{$codigo}", config('app.key'))) {
        probarCodigo($codigo)->assertSessionHasErrors('codigo');
        expect(Cita::count())->toBe(0);
    }
});

test('un correo comprobado no vale para otro correo', function () {
    $codigo = pedirCodigo();
    $this->eleccion['hora'] = '03:00';
    probarCodigo($codigo);
    $this->eleccion['hora'] = '09:00';

    $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado(['correo' => 'otra@example.com']));
    $this->post(route('reservar.confirmar', $this->eleccion))->assertRedirect(route('reservar', $this->eleccion));

    expect(Cita::count())->toBe(0);
});

test('reenviar pide esperar un minuto y anula el anterior', function () {
    $primero = pedirCodigo();

    $this->post(route('reservar.reenviar', $this->eleccion))->assertSessionHasErrors('codigo');
    Notification::assertSentOnDemandTimes(CodigoParaReservar::class, 1);

    $this->travel(61)->seconds();
    $this->post(route('reservar.reenviar', $this->eleccion))->assertSessionHasNoErrors();
    Notification::assertSentOnDemandTimes(CodigoParaReservar::class, 2);

    if (ultimoCodigo() !== $primero) {
        probarCodigo($primero)->assertSessionHasErrors('codigo');
    }
});

test('no sirve para llenar de correos a otra persona', function () {
    foreach (range(1, 8) as $vez) {
        $this->flushSession();
        $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado());
        $this->travel(61)->seconds();
    }

    Notification::assertSentOnDemandTimes(CodigoParaReservar::class, 5);
    expect(EventoSeguridad::where('tipo', TipoEvento::LimiteCodigos)->exists())->toBeTrue();
});

test('los formularios con errores no gastan códigos', function () {
    foreach (range(1, 12) as $vez) {
        $this->post(route('reservar.datos', $this->eleccion), $vez % 2 === 0 ? [] : datosDeInvitado(['telefono' => '1']))
            ->assertSessionHasErrors('telefono');
    }

    foreach (range(1, 5) as $vez) {
        $this->flushSession();
        $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado())->assertSessionHasNoErrors();
        $this->travel(61)->seconds();
    }

    Notification::assertSentOnDemandTimes(CodigoParaReservar::class, 5);
    $this->flushSession();
    $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado())->assertSessionHasErrors('codigo');
    $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado(['correo' => 'otra@example.com']))->assertSessionHasNoErrors();
});

test('por conexión hay un límite que cuenta todo', function () {
    foreach (range(1, 30) as $vez) {
        $this->post(route('reservar.datos', $this->eleccion), []);
    }

    $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado())->assertSessionHasErrors();
    Notification::assertNothingSent();
});

test('la respuesta es igual exista o no una cuenta', function () {
    User::factory()->paciente()->create(['email' => 'activa@example.com']);
    User::factory()->paciente()->suspendida()->create(['email' => 'suspendida@example.com']);
    $respuestas = [];

    foreach (['nadie@example.com', 'activa@example.com', 'suspendida@example.com', $this->odontologo->user->email] as $correo) {
        $this->flushSession();
        $envio = $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado(['correo' => $correo]));
        $props = $this->get($envio->headers->get('Location'))->inertiaProps();
        $respuestas[] = [$envio->status(), $envio->headers->get('Location'), [...$props, 'correo' => null]];
    }

    expect(array_unique($respuestas, SORT_REGULAR))->toHaveCount(1);
});

test('la hora ocupada justo antes vuelve a la hora y conserva lo demás', function () {
    $codigo = pedirCodigo();
    Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create();

    $sinHora = ['servicio' => $this->servicio->id, 'dia' => '2027-03-08'];
    probarCodigo($codigo)
        ->assertRedirect(route('reservar', $sinHora))
        ->assertSessionHas('error', 'Esa hora se acaba de ocupar. Elige otra.');

    $this->get(route('reservar', [...$sinHora, 'hora' => '10:00']))
        ->assertInertia(fn (Pagina $pagina) => $pagina->where('paso', 'confirmar')->where('persona.nombre', 'Persona de Prueba'));
    $this->post(route('reservar.confirmar', [...$sinHora, 'hora' => '10:00']))->assertRedirect(route('reservar.lista'));

    expect(Cita::where('creada_por', null)->count())->toBe(1);
});

test('reutiliza la ficha solo si coinciden correo y nombre', function (string $nombre, int $fichas) {
    Paciente::factory()->create(['nombre' => 'Persona de Prueba', 'correo' => 'persona@example.com']);

    probarCodigo(pedirCodigo(['nombre' => $nombre]));

    expect(Cita::count())->toBe(1)->and(Paciente::count())->toBe($fichas);
})->with([['persona DE prueba', 1], ['Otra Persona', 2]]);

test('una ficha con el mismo teléfono y otro correo no se reutiliza', function () {
    Paciente::factory()->create(['nombre' => 'Persona de Prueba', 'telefono' => '+59100000001']);

    probarCodigo(pedirCodigo());

    expect(Paciente::count())->toBe(2);
});

test('el tope cuenta todas las fichas del correo', function () {
    foreach (['Persona Uno' => '10:00', 'Persona Dos' => '11:00'] as $nombre => $hora) {
        Cita::factory()->para($this->odontologo, "2027-03-08 {$hora}")->create([
            'paciente_id' => Paciente::factory()->create(['nombre' => $nombre, 'correo' => 'persona@example.com'])->id,
        ]);
    }

    probarCodigo(pedirCodigo())
        ->assertSessionHas('error', 'Ya tienes 2 citas pendientes. Cancela una para reservar otra.');

    expect(Cita::count())->toBe(2);
});

test('si el correo es de una cuenta activa la cita va a esa cuenta', function (string $nombre, int $fichas) {
    $user = User::factory()->paciente()->create(['email' => 'persona@example.com', 'name' => 'Persona de Prueba']);

    probarCodigo(pedirCodigo(['nombre' => $nombre]));

    expect(Cita::sole()->paciente->user_id)->toBe($user->id)
        ->and($user->pacientes()->count())->toBe($fichas)
        ->and($user->titular->telefono)->toBe('+59100000000');

    $this->get(route('reservar.lista'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('tieneCuenta', true)
        ->where('datos', null));
})->with([['Persona de Prueba', 1], ['Hija de Prueba', 2]]);

test('si el correo es de una cuenta suspendida no reserva', function () {
    User::factory()->paciente()->suspendida()->create(['email' => 'persona@example.com']);

    probarCodigo(pedirCodigo())
        ->assertSessionHas('error', 'No podemos reservar con ese correo. Comunícate con el consultorio.');

    expect(Cita::count())->toBe(0);
});

test('si el correo es del personal queda como ficha sin cuenta', function () {
    probarCodigo(pedirCodigo(['correo' => $this->odontologo->user->email]));

    expect(Cita::sole()->paciente->user_id)->toBeNull()
        ->and($this->odontologo->user->pacientes()->count())->toBe(0);
});

test('si falla el correo de confirmación la cita queda', function () {
    $codigo = pedirCodigo();
    Notification::swap(new class
    {
        public function __call(string $metodo, array $argumentos): never
        {
            throw new RuntimeException('correo caído');
        }
    });
    Log::shouldReceive('error')->once();

    probarCodigo($codigo)->assertRedirect(route('reservar.lista'));

    expect(Cita::count())->toBe(1);
});

test('si falla el correo del código lo dice y se puede repetir', function () {
    Notification::swap(new class
    {
        public function __call(string $metodo, array $argumentos): never
        {
            throw new RuntimeException('correo caído');
        }
    });
    Log::shouldReceive('error')->twice();

    foreach (range(1, 2) as $vez) {
        $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado())
            ->assertSessionHasErrors(['codigo' => 'No pudimos enviar el código. Inténtalo otra vez.']);
    }
});

test('no se reserva sin comprobar el correo', function () {
    $this->post(route('reservar.confirmar', $this->eleccion))->assertRedirect();
    pedirCodigo();
    $this->post(route('reservar.confirmar', $this->eleccion))->assertRedirect();
    $this->post(route('reservar.codigo', $this->eleccion), ['codigo' => 'abc'])->assertSessionHasErrors('codigo');

    expect(Cita::count())->toBe(0);
});

test('los límites del paciente valen sin cuenta', function (string $dia, string $hora) {
    $codigo = pedirCodigo();
    $this->eleccion = [...$this->eleccion, 'dia' => $dia, 'hora' => $hora];
    probarCodigo($codigo);

    expect(Cita::count())->toBe(0);
})->with([['2027-03-01', '16:00'], ['2027-05-31', '09:00'], ['2027-03-07', '09:00'], ['2027-03-08', '09:10']]);

test('pide datos válidos', function (array $cambios, string $campo) {
    $this->post(route('reservar.datos', $this->eleccion), datosDeInvitado($cambios))->assertSessionHasErrors($campo);
    Notification::assertNothingSent();
})->with([
    [['nombre' => ''], 'nombre'],
    [['nombre' => ['x']], 'nombre'],
    [['telefono' => '123'], 'telefono'],
    [['correo' => 'nada'], 'correo'],
    [['correo' => ['a@example.com']], 'correo'],
]);
