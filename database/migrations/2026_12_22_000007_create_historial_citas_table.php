<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('historial_citas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cita_id')->index()->constrained('citas')->restrictOnDelete();
            $table->string('accion', 40);
            $table->jsonb('antes')->nullable();
            $table->jsonb('despues')->nullable();
            $table->foreignId('user_id')->nullable()->index()->constrained()->restrictOnDelete();
            $table->timestampTz('creado_en')->useCurrent();
        });

        DB::unprepared(<<<'SQL'
            create or replace function historial_citas_solo_agrega() returns trigger language plpgsql as $$
            begin
                raise exception 'historial_citas solo permite agregar';
            end;
            $$;

            create trigger historial_citas_solo_agrega
                before update or delete or truncate on historial_citas
                for each statement execute function historial_citas_solo_agrega();
            SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('historial_citas');
        DB::statement('drop function if exists historial_citas_solo_agrega()');
    }
};
