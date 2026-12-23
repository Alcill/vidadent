<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pacientes', function (Blueprint $table) {
            $table->string('correo')->nullable()->index();
        });

        DB::statement('alter table pacientes add constraint pacientes_correo_minusculas check (correo = lower(correo))');
        DB::statement('alter table pacientes add constraint pacientes_correo_sin_cuenta check (correo is null or user_id is null)');
    }

    public function down(): void
    {
        Schema::table('pacientes', function (Blueprint $table) {
            $table->dropColumn('correo');
        });
    }
};
