<?php

use App\Support\DestinoDeCorreo;
use App\Support\FalloDeCorreo;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mime\Address;

function conServidorReal(): void
{
    // Transporte en memoria, nada sale
    config([
        'mail.default' => 'smtp',
        'mail.mailers.smtp' => ['transport' => 'array', 'host' => 'smtp.gmail.com'],
        'mail.from.address' => 'consultorio@gmail.com',
    ]);
}

function enviarA(array $para, array $copia = []): array
{
    Mail::raw('Prueba', fn (Message $mensaje) => $mensaje->to($para)->bcc($copia)->subject('Prueba'));

    return Mail::getSymfonyTransport()->messages()
        ->flatMap(fn ($enviado) => $enviado->getEnvelope()->getRecipients())
        ->map(fn (Address $destino): string => $destino->getAddress())->all();
}

test('el envío espera 10 segundos como máximo', function () {
    expect(config('mail.mailers.smtp.timeout'))->toBe(10);
});

test('las pruebas nunca usan el servidor del .env', function () {
    expect(config('mail.default'))->toBe('array')
        ->and(config('mail.mailers.smtp.host'))->toBe('correo')
        ->and(config('mail.mailers.smtp.password'))->toBeEmpty();
});

test('los dominios reservados no salen a un servidor real', function (string $correo) {
    conServidorReal();

    expect(DestinoDeCorreo::reservado($correo))->toBeTrue()->and(enviarA([$correo]))->toBe([]);
})->with(['demo-001@example.com', 'a@EXAMPLE.org', 'a@example.net', 'a@sub.example.com', 'a@clinica.test', 'a@algo.invalid', 'a@algo.example', 'a@localhost']);

test('los demás sí salen, sin los reservados', function () {
    conServidorReal();

    expect(DestinoDeCorreo::reservado('persona@miexample.com'))->toBeFalse()
        ->and(enviarA(['persona@gmail.com', 'demo@example.com'], ['otra@example.org']))->toBe(['persona@gmail.com']);
});

test('con Mailpit salen todos', function () {
    config(['mail.default' => 'smtp', 'mail.mailers.smtp' => ['transport' => 'array', 'host' => 'correo']]);

    expect(enviarA(['demo@example.com']))->toBe(['demo@example.com']);
});

test('la dirección se muestra tapada', function (string $correo, string $tapado) {
    expect(DestinoDeCorreo::tapado($correo))->toBe($tapado);
})->with([
    ['devprueba@gmail.com', 'de•••••@gmail.com'],
    ['ana@gmail.com', 'a•••••@gmail.com'],
    ['a@gmail.com', 'a•••••@gmail.com'],
]);

test('explica cada fallo en español y sin datos', function (Throwable $e, string $texto) {
    expect(FalloDeCorreo::explicar($e))->toContain($texto)->not->toContain('secreto')->not->toContain('@');
})->with([
    'clave' => [fn () => new TransportException('Failed to authenticate on SMTP server with username "secreto@gmail.com"', 535), 'rechazó el usuario o la clave'],
    'sin internet' => [fn () => new TransportException('Connection could not be established with host "ssl://smtp.gmail.com:465": stream_socket_client(): php_network_getaddresses: getaddrinfo for smtp.gmail.com failed: Temporary failure in name resolution'), 'No hay conexión a internet'],
    'servidor inventado' => [fn () => new TransportException('getaddrinfo for smtp.nada failed: Name or service not known'), 'No existe ese servidor'],
    'puerto equivocado' => [fn () => new TransportException('stream_socket_client(): SSL operation failed with code 1'), 'no es el correcto'],
    'sin respuesta' => [fn () => new TransportException('Connection to "ssl://smtp.gmail.com:465" timed out.'), 'no respondió'],
    'destino rechazado' => [fn () => new TransportException('Expected response code "250" but got code "550", with message "no existe secreto@x"', 550), 'rechazó el envío'],
    'otra cosa' => [fn () => new RuntimeException('secreto'), 'No se pudo armar'],
]);

test('probar-correo dice qué pasó', function () {
    $this->artisan('vidadent:probar-correo', ['correo' => 'nada'])->assertFailed()->expectsOutputToContain('no es válida');
    $this->artisan('vidadent:probar-correo', ['correo' => 'a@gmail.com'])->assertFailed()->expectsOutputToContain('El envío está apagado');

    conServidorReal();
    $this->artisan('vidadent:probar-correo', ['correo' => 'a@example.com'])->assertFailed()->expectsOutputToContain('es de ejemplo');
    $this->artisan('vidadent:probar-correo', ['correo' => 'a@gmail.com'])->assertSuccessful()->expectsOutputToContain('Salió.');

    config(['mail.from.address' => 'hola@example.com']);
    $this->artisan('vidadent:probar-correo', ['correo' => 'a@gmail.com'])->assertFailed()->expectsOutputToContain('Falta el remitente');
});

test('probar-correo no muestra la clave cuando falla', function () {
    config([
        'mail.default' => 'smtp', 'mail.from.address' => 'consultorio@gmail.com',
        'mail.mailers.smtp.host' => '127.0.0.1', 'mail.mailers.smtp.port' => 1,
        'mail.mailers.smtp.username' => 'usuario-de-prueba', 'mail.mailers.smtp.password' => 'clave-de-prueba',
    ]);

    $this->artisan('vidadent:probar-correo', ['correo' => 'a@gmail.com'])
        ->assertFailed()
        ->doesntExpectOutputToContain('clave-de-prueba')
        ->doesntExpectOutputToContain('usuario-de-prueba');
});
