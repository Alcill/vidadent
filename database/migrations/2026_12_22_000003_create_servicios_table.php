<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('servicios', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 80);
            $table->unsignedSmallInteger('duracion_minutos');
            $table->decimal('precio', 8, 2)->nullable();
            $table->boolean('activo')->default(true);
            $table->timestampsTz();
        });

        DB::statement('create unique index servicios_nombre_unico on servicios (lower(nombre))');
        DB::statement("alter table servicios add constraint servicios_nombre_con_texto check (btrim(nombre) <> '')");
        DB::statement('alter table servicios add constraint servicios_duracion_valida check (duracion_minutos between 30 and 240 and duracion_minutos % 30 = 0)');
        DB::statement('alter table servicios add constraint servicios_precio_valido check (precio >= 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('servicios');
    }
};
