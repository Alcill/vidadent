<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('create extension if not exists btree_gist');

        Schema::create('horarios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('odontologo_id')->index()->constrained('odontologos')->restrictOnDelete();
            $table->unsignedSmallInteger('dia');
            $table->time('desde');
            $table->time('hasta');
            $table->timestampsTz();
        });

        DB::statement('alter table horarios add constraint horarios_dia_valido check (dia between 1 and 7)');
        DB::statement('alter table horarios add constraint horarios_orden check (desde < hasta)');
        DB::statement('alter table horarios add constraint horarios_medias_horas check (extract(epoch from desde)::numeric % 1800 = 0 and extract(epoch from hasta)::numeric % 1800 = 0)');
        DB::statement(<<<'SQL'
            alter table horarios add constraint horarios_sin_cruces exclude using gist (
                odontologo_id with =,
                dia with =,
                int4range((extract(epoch from desde))::int, (extract(epoch from hasta))::int) with &&
            )
            SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('horarios');
    }
};
