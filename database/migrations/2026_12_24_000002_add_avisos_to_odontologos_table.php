<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('odontologos', function (Blueprint $table) {
            $table->string('correo_avisos')->nullable();
            $table->string('correo_avisos_pendiente')->nullable();
            $table->boolean('avisar_reservas')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('odontologos', function (Blueprint $table) {
            $table->dropColumn(['correo_avisos', 'correo_avisos_pendiente', 'avisar_reservas']);
        });
    }
};
