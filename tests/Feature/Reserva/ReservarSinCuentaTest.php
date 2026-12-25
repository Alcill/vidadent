<?php

use App\Enums\EstadoCita;
use App\Enums\TipoEvento;
use App\Models\Cita;
use App\Models\EventoSeguridad;
use App\Models\HistorialCita;
use App\Models\Paciente;
use App\Models\Servicio;
use App\Models\User;
use App\Notifications\CitaDelPaciente;
use App\Services\AvisosDeCita;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Pagina;

beforeEach(function () {
    $this->travelTo(enBolivia('2027-03-01 10:00'));
    $this->odontologo = odontologoConHorario();
    $this->servicio = Servicio::factory()->create(['nombre' => 'Limpieza', 'duracion_minutos' => 30]);
    $this->eleccion = ['servicio' => $this->servicio->id, 'dia' => '2027-03-08', 'hora' => '09:00'];
    Notification::fake();
});

function agendar(array $datos = [], array $eleccion = [])
{
    return test()->post(route('reservar.confirmar', [...test()->eleccion, ...$eleccion]), [
        'nombre' => 'Persona de Prueba',
        'celular' => '00000001',
        ...$datos,
    ]);
}

test('se agenda con nombre y celular, sin correos al paciente', function () {
    agendar(['nombre' => ' Persona  de Prueba ', 'celular' => '0000 0001'])->assertRedirect(route('reservar.lista'));

    $cita = Cita::sole();
    expect($cita->creada_por)->toBeNull()
        ->and($cita->inicio->equalTo(enBolivia('2027-03-08 09:00')))->toBeTrue()
        ->and($cita->paciente->only(['nombre', 'telefono', 'correo', 'user_id', 'permiso_mensajes_en']))->toBe([
            'nombre' => 'Persona de Prueba',
            'telefono' => '+59100000001',
            'correo' => null,
            'user_id' => null,
            'permiso_mensajes_en' => null,
        ])
        ->and(HistorialCita::sole()->user_id)->toBeNull();
    Notification::assertCount(1);
    Notification::assertSentOnDemandTimes(CitaDelPaciente::class, 1);
});

test('el WhatsApp lleva a la cita correcta y la firma protege el enlace', function () {
    agendar(eleccion: ['hora' => '10:00']);
    $this->flushSession();
    agendar(['nombre' => 'Otra Persona']);
    $cita = Cita::latest('id')->first();

    $whatsapp = $this->get(route('reservar.lista'))->assertInertia(fn (Pagina $pagina) => $pagina
        ->component('reserva-lista')
        ->where('cita.id', $cita->id)
        ->where('cita.paciente', 'Otra Persona')
        ->where('cita.hora', '09:00'))->inertiaProps('whatsapp');

    expect($whatsapp)->toStartWith('https://wa.me/59100000001?text=');
    $texto = rawurldecode(explode('text=', $whatsapp)[1]);
    expect($texto)->toContain('lunes 8 de marzo, a las 09:00')->toContain('Limpieza');

    preg_match('#https?://\S+#', $texto, $enlace);
    $this->flushSession();
    $this->get($enlace[0])->assertOk()->assertInertia(fn (Pagina $pagina) => $pagina
        ->component('cita')->where('cita.id', $cita->id)->where('cita.sePuedeCancelar', true));
    $this->get($enlace[0].'0')->assertForbidden();
});

test('el nombre y el celular no van en la dirección', function (array $eleccion) {
    Cita::factory()->para($this->odontologo, '2027-03-08 11:00')->create();
    $destino = urldecode((string) agendar(eleccion: $eleccion)->headers->get('Location'));

    expect($destino)->not->toContain('Persona')->not->toContain('00000001');
})->with([[[]], [['hora' => '11:00']]]);

test('la hora ocupada propone otra y conserva los datos', function () {
    Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create();
    $sinHora = ['servicio' => $this->servicio->id, 'dia' => '2027-03-08'];

    agendar()->assertRedirect(route('reservar', $sinHora))->assertSessionHas('error', 'Esa hora se acaba de ocupar.');

    $this->get(route('reservar', $sinHora))->assertInertia(fn (Pagina $pagina) => $pagina
        ->where('paso', 'hora')
        ->where('eleccion.hora', '09:30')
        ->where('datos', ['nombre' => 'Persona de Prueba', 'celular' => '00000001']));
});

test('tocar dos veces crea una sola cita', function () {
    agendar()->assertRedirect(route('reservar.lista'));
    agendar()->assertRedirect(route('reservar.lista'));

    expect(Cita::count())->toBe(1);
});

test('el tope es por celular aunque se escriba distinto', function (string $celular) {
    agendar(eleccion: ['hora' => '10:00']);
    agendar(['nombre' => 'Hija de Prueba'], ['hora' => '11:00']);

    agendar(['nombre' => 'Hijo de Prueba', 'celular' => $celular])
        ->assertRedirect(route('reservar', $this->eleccion))
        ->assertSessionHasErrors(['tope' => 'Ese celular ya tiene 2 citas. Escríbenos por WhatsApp.']);

    expect(Cita::count())->toBe(2)->and(Paciente::count())->toBe(2);
})->with(['00000001', '0000-0001', '+591 0000 0001', '00591 00000001', '(591) 00000001']);

test('una cita cancelada deja lugar para otra', function () {
    agendar(eleccion: ['hora' => '10:00']);
    agendar(eleccion: ['hora' => '11:00']);
    Cita::query()->limit(1)->update(['estado' => EstadoCita::Cancelada]);

    agendar()->assertRedirect(route('reservar.lista'));
});

test('la ficha se reutiliza solo si coinciden celular y nombre', function (string $nombre, int $fichas) {
    $ficha = Paciente::factory()->create(['nombre' => 'Persona de Prueba', 'telefono' => '+59100000001', 'correo' => 'persona@example.com']);
    $antes = $ficha->refresh()->getAttributes();

    agendar(['nombre' => $nombre]);

    expect(Cita::count())->toBe(1)
        ->and(Paciente::count())->toBe($fichas)
        ->and($ficha->refresh()->getAttributes())->toBe($antes);
})->with([['persona DE prueba', 1], ['Otra Persona', 2]]);

test('el celular de una cuenta no une, no cambia y no revela nada', function () {
    $user = User::factory()->paciente()->create(['name' => 'Persona de Prueba']);
    $user->titular->update(['telefono' => '+59100000001']);
    $antes = $user->titular->refresh()->getAttributes();

    foreach (['09:00', '10:00'] as $hora) {
        Cita::factory()->para($this->odontologo, "2027-03-09 {$hora}")->create(['paciente_id' => $user->titular->id]);
    }

    agendar()->assertRedirect(route('reservar.lista'));
    $conCuenta = $this->get(route('reservar.lista'))->inertiaProps();
    $cita = Cita::whereNull('creada_por')->sole();

    expect($cita->paciente->user_id)->toBeNull()
        ->and($cita->paciente_id)->not->toBe($user->titular->id)
        ->and($user->titular->refresh()->getAttributes())->toBe($antes);

    $this->flushSession();
    agendar(['celular' => '00000002'], ['hora' => '10:00']);
    $sinCuenta = $this->get(route('reservar.lista'))->inertiaProps();

    expect(array_keys($conCuenta))->toBe(array_keys($sinCuenta))
        ->and(array_keys($conCuenta['cita']))->toBe(array_keys($sinCuenta['cita']));
});

test('por conexión entran 10 reservas por hora', function () {
    config(['vidadent.whatsapp' => '00000000']);
    $horas = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30'];

    foreach ($horas as $i => $hora) {
        $this->flushSession();
        agendar(['celular' => sprintf('0000%04d', $i)], ['hora' => $hora])->assertRedirect(route('reservar.lista'));
    }

    $this->flushSession();
    $this->from(route('reservar', $this->eleccion));
    agendar(['celular' => '00000099'], ['hora' => '15:00'])
        ->assertRedirect(route('reservar', $this->eleccion))
        ->assertSessionHasErrors('limite');
    agendar(['celular' => '00000099'], ['hora' => '15:00'])->assertSessionHasErrors('limite');

    $evento = EventoSeguridad::sole();
    expect(Cita::count())->toBe(10)
        ->and($evento->tipo)->toBe(TipoEvento::LimiteReservas)
        ->and(json_encode($evento->getAttributes()))->not->toContain('00000099')->not->toContain('Persona');

    $this->travel(61)->minutes();
    agendar(['celular' => '00000099'], ['hora' => '15:00'])->assertRedirect(route('reservar.lista'));
});

test('los envíos con error tienen su propio tope', function () {
    foreach (range(1, 30) as $vez) {
        agendar(['celular' => '1'])->assertSessionHasErrors('celular');
    }

    agendar()->assertSessionHasErrors('limite');
    expect(Cita::count())->toBe(0);
});

test('con cuenta no vale el límite por conexión', function () {
    config(['vidadent.reservas_por_conexion' => 0]);

    $this->actingAs(User::factory()->paciente()->create());
    agendar()->assertRedirect(route('reservar.lista'));
});

test('el campo trampa no deja agendar', function () {
    agendar(['asunto' => 'Oferta'])->assertSessionHasErrors('asunto');

    expect(Cita::count())->toBe(0);
});

test('los límites del paciente valen sin cuenta', function (string $dia, string $hora) {
    agendar(eleccion: ['dia' => $dia, 'hora' => $hora]);

    expect(Cita::count())->toBe(0)->and(Paciente::count())->toBe(0);
})->with([['2027-03-01', '16:00'], ['2027-05-31', '09:00'], ['2027-03-07', '09:00'], ['2027-03-08', '09:10']]);

test('pide datos válidos', function (array $datos, string $campo) {
    agendar($datos)->assertSessionHasErrors($campo);

    expect(Cita::count())->toBe(0);
})->with([
    [['nombre' => ''], 'nombre'],
    [['nombre' => ['x']], 'nombre'],
    [['celular' => ''], 'celular'],
    [['celular' => '123'], 'celular'],
    [['celular' => ['1']], 'celular'],
]);

test('acepta números de otro país', function () {
    agendar(['celular' => '+54 000 0000 0001'])->assertRedirect(route('reservar.lista'));

    expect(Paciente::sole()->telefono)->toBe('+5400000000001');
});

test('la cita agendada no se ve desde otra sesión', function () {
    agendar();
    $this->flushSession();

    $this->get(route('reservar.lista'))->assertRedirect(route('reservar'));
});

test('las rutas del código ya no existen', function () {
    foreach (['reservar/datos', 'reservar/codigo', 'reservar/codigo/reenviar'] as $ruta) {
        $this->post($ruta)->assertNotFound();
    }

    expect(collect(Route::getRoutes()->getRoutesByName())->keys()->filter(
        fn (string $nombre): bool => str_contains($nombre, 'codigo') && str_starts_with($nombre, 'reservar'),
    ))->toBeEmpty();
});

test('la ficha con correo comprobado sigue recibiendo avisos', function () {
    $ficha = Paciente::factory()->create(['correo' => 'persona@example.com']);
    $cita = Cita::factory()->para($this->odontologo, '2027-03-08 09:00')->create(['paciente_id' => $ficha->id]);

    expect(app(AvisosDeCita::class)->cancelada($cita))->toBeTrue()
        ->and($ficha->refresh()->correo)->toBe('persona@example.com');
});
