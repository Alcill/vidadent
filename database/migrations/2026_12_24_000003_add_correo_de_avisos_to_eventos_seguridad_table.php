<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const TIPOS = [
        'ingreso_correcto',
        'ingreso_fallido',
        'limite_alcanzado',
        'limite_reservas',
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
        $this->permitir([...self::TIPOS, 'correo_avisos_pedido', 'correo_avisos_confirmado']);
    }

    public function down(): void
    {
        DB::table('eventos_seguridad')->where('tipo', 'correo_avisos_pedido')->update(['tipo' => 'cambio_correo_pedido']);
        DB::table('eventos_seguridad')->where('tipo', 'correo_avisos_confirmado')->update(['tipo' => 'cambio_correo_confirmado']);
        $this->permitir(self::TIPOS);
    }

    /**
     * @param  list<string>  $tipos
     */
    private function permitir(array $tipos): void
    {
        $lista = "'".implode("', '", $tipos)."'";

        DB::statement('alter table eventos_seguridad drop constraint eventos_seguridad_tipo_check');
        DB::statement("alter table eventos_seguridad add constraint eventos_seguridad_tipo_check check (tipo in ({$lista}))");
    }
};
