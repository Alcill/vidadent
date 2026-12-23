<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('citas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')->constrained('pacientes')->restrictOnDelete();
            $table->foreignId('odontologo_id')->constrained('odontologos')->restrictOnDelete();
            $table->foreignId('servicio_id')->index()->constrained('servicios')->restrictOnDelete();
            $table->timestampTz('inicio');
            $table->timestampTz('fin');
            $table->enum('estado', ['reservada', 'atendida', 'cancelada', 'no_asistio'])->default('reservada');
            $table->foreignId('creada_por')->index()->constrained('users')->restrictOnDelete();
            $table->timestampsTz();
            $table->index(['odontologo_id', 'inicio']);
            $table->index(['paciente_id', 'inicio']);
        });

        DB::statement('alter table citas add constraint citas_orden check (inicio < fin)');
        DB::statement(<<<'SQL'
            alter table citas add constraint citas_sin_cruces exclude using gist (
                odontologo_id with =,
                tstzrange(inicio, fin, '[)') with &&
            ) where (estado <> 'cancelada')
            SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('citas');
    }
};
