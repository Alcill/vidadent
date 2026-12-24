<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const TIPOS = [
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
    ];

    public function up(): void
    {
        $this->cambiar('limite_codigos', 'limite_reservas');
    }

    public function down(): void
    {
        $this->cambiar('limite_reservas', 'limite_codigos');
    }

    private function cambiar(string $sale, string $entra): void
    {
        $lista = "'".implode("', '", [...self::TIPOS, $entra])."'";

        DB::table('eventos_seguridad')->where('tipo', $sale)->update(['tipo' => 'limite_alcanzado']);
        DB::statement('alter table eventos_seguridad drop constraint eventos_seguridad_tipo_check');
        DB::statement("alter table eventos_seguridad add constraint eventos_seguridad_tipo_check check (tipo in ({$lista}))");
    }
};
