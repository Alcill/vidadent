<?php

use App\Http\Controllers\Cuentas\ClaveController;
use App\Http\Controllers\Cuentas\CompletarDatosController;
use App\Http\Controllers\Cuentas\CorreoController;
use App\Http\Controllers\Cuentas\DobleFactorController;
use App\Http\Controllers\Cuentas\GoogleController;
use App\Http\Controllers\Cuentas\MiCuentaController;
use App\Http\Controllers\Cuentas\RegistroController;
use App\Http\Controllers\InicioController;
use App\Http\Controllers\MarcaController;
use App\Http\Controllers\MisCitasController;
use App\Http\Controllers\Odontologo\AgendaController;
use App\Http\Controllers\Odontologo\AgendarController;
use App\Http\Controllers\Odontologo\AvisosController;
use App\Http\Controllers\Odontologo\BloqueoController;
use App\Http\Controllers\Odontologo\CitaController;
use App\Http\Controllers\Odontologo\HorarioController;
use App\Http\Controllers\Odontologo\PacienteController;
use App\Http\Controllers\Odontologo\ServicioController;
use App\Http\Controllers\PortadaController;
use App\Http\Controllers\Reserva\CitaPorEnlaceController;
use App\Http\Controllers\Reserva\ReservarController;
use App\Http\Controllers\SistemaController;
use Illuminate\Support\Facades\Route;

Route::get('/', PortadaController::class)->name('portada');
Route::get('marca/{archivo}', MarcaController::class)->withoutMiddleware('web')->name('marca');

Route::middleware('listo-para-reservar')->group(function () {
    Route::get('reservar', [ReservarController::class, 'show'])->name('reservar');
    Route::post('reservar', [ReservarController::class, 'confirmar'])
        ->middleware(['throttle:reservar-con-cuenta', 'limite-de-reservas'])
        ->block()
        ->name('reservar.confirmar');
    Route::get('reservar/lista', [ReservarController::class, 'lista'])->name('reservar.lista');
});

Route::middleware(['enlace-de-cita', 'throttle:30,1'])->group(function () {
    Route::get('cita/{cita}', [CitaPorEnlaceController::class, 'show'])->name('cita.ver');
    Route::post('cita/{cita}/cancelar', [CitaPorEnlaceController::class, 'cancelar'])->name('cita.cancelar');
});

Route::middleware('guest')->group(function () {
    Route::get('registro', [RegistroController::class, 'create'])->name('registro');
    Route::post('registro', [RegistroController::class, 'store'])->middleware('throttle:registro')->name('registro.guardar');

    Route::middleware('throttle:google')->group(function () {
        Route::get('ingresar/google', [GoogleController::class, 'redirigir'])->name('google.ir');
        Route::get('ingresar/google/retorno', [GoogleController::class, 'retorno'])->name('google.retorno');
    });
});

Route::middleware('auth')->group(function () {
    Route::get('inicio', InicioController::class)->name('inicio');
    Route::patch('verificar-correo', [CorreoController::class, 'corregir'])
        ->middleware('throttle:corregir-correo')
        ->name('correo.corregir');

    Route::middleware('verified')->group(function () {
        Route::get('mi-cuenta/doble-factor', DobleFactorController::class)
            ->middleware('password.confirm')
            ->name('doble-factor');

        Route::middleware('rol:paciente')->group(function () {
            Route::get('completar-datos', [CompletarDatosController::class, 'create'])->name('completar-datos');
            Route::post('completar-datos', [CompletarDatosController::class, 'store'])->name('completar-datos.guardar');
        });

        Route::middleware(['doble-factor', 'datos-completos'])->group(function () {
            Route::middleware('rol:paciente')->group(function () {
                Route::get('mis-citas', [MisCitasController::class, 'index'])->name('mis-citas');
                Route::post('mis-citas/{cita}/cancelar', [MisCitasController::class, 'cancelar'])
                    ->whereNumber('cita')
                    ->name('mis-citas.cancelar');
            });
            Route::middleware(['rol:odontologo', 'cache.headers:no_store'])->group(function () {
                Route::get('agenda', [AgendaController::class, 'dia'])->name('agenda');
                Route::get('agenda/semana', [AgendaController::class, 'semana'])->name('agenda.semana');
                Route::get('agenda/agendar', [AgendarController::class, 'anotar'])->name('agenda.agendar');
                Route::post('agenda/pacientes', PacienteController::class)
                    ->middleware('throttle:buscar-pacientes')
                    ->name('agenda.pacientes');
                Route::post('agenda/citas', [CitaController::class, 'store'])->name('agenda.citas.anotar');
                Route::whereNumber('cita')->group(function () {
                    Route::get('agenda/citas/{cita}/mover', [AgendarController::class, 'mover'])->name('agenda.citas.elegir');
                    Route::put('agenda/citas/{cita}/hora', [CitaController::class, 'mover'])->name('agenda.citas.mover');
                    Route::post('agenda/citas/{cita}/cancelar', [CitaController::class, 'cancelar'])->name('agenda.citas.cancelar');
                    Route::post('agenda/citas/{cita}/marcar', [CitaController::class, 'marcar'])->name('agenda.citas.marcar');
                });

                Route::get('horarios', [HorarioController::class, 'edit'])->name('horarios');
                Route::put('horarios', [HorarioController::class, 'update'])->name('horarios.guardar');
                Route::get('bloqueos', [BloqueoController::class, 'index'])->name('bloqueos');
                Route::post('bloqueos', [BloqueoController::class, 'store'])->name('bloqueos.crear');
                Route::delete('bloqueos/{bloqueo}', [BloqueoController::class, 'destroy'])->name('bloqueos.quitar');

                Route::middleware('throttle:10,1')->group(function () {
                    Route::patch('mi-cuenta/avisos', [AvisosController::class, 'reservas'])->name('mi-cuenta.avisos.reservas');
                    Route::put('mi-cuenta/avisos/correo', [AvisosController::class, 'pedir'])->name('mi-cuenta.avisos.correo');
                    Route::get('mi-cuenta/avisos/correo/{codigo}', [AvisosController::class, 'confirmar'])->name('mi-cuenta.avisos.confirmar');
                });
                Route::delete('mi-cuenta/avisos/correo', [AvisosController::class, 'cancelar'])->name('mi-cuenta.avisos.cancelar');

                Route::get('servicios', [ServicioController::class, 'index'])->name('servicios');
                Route::post('servicios', [ServicioController::class, 'store'])->name('servicios.crear');
                Route::put('servicios/{servicio}', [ServicioController::class, 'update'])->name('servicios.guardar');
                Route::post('servicios/{servicio}/activar', [ServicioController::class, 'activar'])->name('servicios.activar');
                Route::post('servicios/{servicio}/desactivar', [ServicioController::class, 'desactivar'])->name('servicios.desactivar');
            });

            Route::middleware(['rol:administrador', 'cache.headers:no_store'])->group(function () {
                Route::get('sistema', [SistemaController::class, 'show'])->name('sistema');
                Route::post('sistema/lista', [SistemaController::class, 'reenviar'])
                    ->middleware('throttle:20,1')
                    ->name('sistema.reenviar');
            });

            Route::get('mi-cuenta', [MiCuentaController::class, 'edit'])->name('mi-cuenta');
            Route::patch('mi-cuenta', [MiCuentaController::class, 'update'])
                ->middleware('throttle:10,1')
                ->name('mi-cuenta.guardar');
            Route::get('mi-cuenta/correo/{codigo}', [CorreoController::class, 'confirmar'])
                ->middleware('throttle:10,1')
                ->name('mi-cuenta.correo.confirmar');
            Route::delete('mi-cuenta/correo', [CorreoController::class, 'cancelar'])->name('mi-cuenta.correo.cancelar');
            Route::put('mi-cuenta/contrasena', [ClaveController::class, 'update'])
                ->middleware('throttle:6,1')
                ->name('mi-cuenta.contrasena');
            Route::post('mi-cuenta/contrasena', [ClaveController::class, 'enlace'])
                ->middleware('throttle:6,1')
                ->name('mi-cuenta.enlace');
        });
    });
});
