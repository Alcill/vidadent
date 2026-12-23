<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pacientes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->index()->constrained()->restrictOnDelete();
            $table->boolean('es_titular')->default(false);
            $table->string('nombre');
            $table->string('telefono', 16);
            $table->timestamp('acepta_mensajes_en')->nullable();
            $table->timestamps();
        });

        DB::statement('create unique index pacientes_titular_unico on pacientes (user_id) where es_titular');
        DB::statement('alter table pacientes add constraint pacientes_titular_con_cuenta check (not es_titular or user_id is not null)');
        DB::statement("alter table pacientes add constraint pacientes_telefono_internacional check (telefono ~ '^\\+[1-9][0-9]{7,14}$')");
    }

    public function down(): void
    {
        Schema::dropIfExists('pacientes');
    }
};
