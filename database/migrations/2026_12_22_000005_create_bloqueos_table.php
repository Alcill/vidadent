<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bloqueos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('odontologo_id')->constrained('odontologos')->restrictOnDelete();
            $table->timestampTz('inicio');
            $table->timestampTz('fin');
            $table->string('motivo', 120)->nullable();
            $table->timestampsTz();
            $table->index(['odontologo_id', 'inicio']);
        });

        DB::statement('alter table bloqueos add constraint bloqueos_orden check (inicio < fin)');
    }

    public function down(): void
    {
        Schema::dropIfExists('bloqueos');
    }
};
