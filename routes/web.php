<?php

use App\Http\Controllers\Cuentas\ClaveController;
use App\Http\Controllers\Cuentas\CompletarDatosController;
use App\Http\Controllers\Cuentas\CorreoController;
use App\Http\Controllers\Cuentas\DobleFactorController;
use App\Http\Controllers\Cuentas\GoogleController;
use App\Http\Controllers\Cuentas\MiCuentaController;
use App\Http\Controllers\Cuentas\RegistroController;
use App\Http\Controllers\InicioController;
use App\Http\Controllers\Odontologo\BloqueoController;
use App\Http\Controllers\Odontologo\HorarioController;
use App\Http\Controllers\Odontologo\ServicioController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'portada')->name('portada');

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
            Route::inertia('mis-citas', 'mis-citas')->middleware('rol:paciente')->name('mis-citas');
            Route::inertia('agenda', 'agenda')->middleware('rol:odontologo')->name('agenda');
            Route::middleware('rol:odontologo')->group(function () {
                Route::get('horarios', [HorarioController::class, 'edit'])->name('horarios');
                Route::put('horarios', [HorarioController::class, 'update'])->name('horarios.guardar');
                Route::post('bloqueos', [BloqueoController::class, 'store'])->name('bloqueos.crear');
                Route::delete('bloqueos/{bloqueo}', [BloqueoController::class, 'destroy'])->name('bloqueos.quitar');

                Route::get('servicios', [ServicioController::class, 'index'])->name('servicios');
                Route::post('servicios', [ServicioController::class, 'store'])->name('servicios.crear');
                Route::put('servicios/{servicio}', [ServicioController::class, 'update'])->name('servicios.guardar');
                Route::post('servicios/{servicio}/activar', [ServicioController::class, 'activar'])->name('servicios.activar');
                Route::post('servicios/{servicio}/desactivar', [ServicioController::class, 'desactivar'])->name('servicios.desactivar');
            });

            Route::inertia('sistema', 'sistema')->middleware('rol:administrador')->name('sistema');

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
