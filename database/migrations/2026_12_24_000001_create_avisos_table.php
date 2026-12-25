<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('avisos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('odontologo_id')->constrained('odontologos')->restrictOnDelete();
            $table->foreignId('cita_id')->nullable()->constrained('citas')->restrictOnDelete();
            $table->foreignId('pedido_por')->nullable()->constrained('users')->restrictOnDelete();
            $table->enum('tipo', ['lista', 'lista_reenviada', 'reserva', 'cancelacion']);
            $table->enum('canal', ['correo'])->default('correo');
            $table->enum('estado', ['pendiente', 'enviado', 'fallido'])->default('pendiente');
            $table->unsignedSmallInteger('intentos')->default(0);
            $table->string('error', 160)->nullable();
            $table->string('clave', 80)->unique();
            $table->timestampTz('enviado_en')->nullable();
            $table->timestampTz('creado_en')->useCurrent()->index();
            $table->index(['tipo', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('avisos');
    }
};
