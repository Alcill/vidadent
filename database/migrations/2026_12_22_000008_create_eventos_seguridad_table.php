<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('eventos_seguridad', function (Blueprint $table) {
            $table->id();
            $table->enum('tipo', [
                'ingreso_correcto',
                'ingreso_fallido',
                'limite_alcanzado',
                'contrasena_cambiada',
                'contrasena_restablecida',
                'cambio_correo_pedido',
                'cambio_correo_confirmado',
                'doble_factor_activado',
                'doble_factor_desactivado',
                'google_unido',
                'cuenta_suspendida',
                'personal_creado',
            ]);
            $table->foreignId('user_id')->nullable()->index()->constrained()->restrictOnDelete();
            $table->ipAddress('ip')->nullable();
            $table->timestampTz('creado_en')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('eventos_seguridad');
    }
};
