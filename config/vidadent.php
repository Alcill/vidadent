<?php

return [

    'zona_horaria' => 'America/La_Paz',

    'dias_minimo' => 1,

    'dias_maximo' => 60,

    'minutos_entre_inicios' => 30,

    'horas_para_cancelar' => 24,

    'citas_pendientes' => 2,

    // Por hora, sin cuenta
    'reservas_por_conexion' => 10,

    'errores_por_conexion' => 30,

    'telefono' => env('CONSULTORIO_TELEFONO'),

    'whatsapp' => env('CONSULTORIO_WHATSAPP'),

    'direccion' => env('CONSULTORIO_DIRECCION'),

    'dias_eventos_seguridad' => 180,

    'dias_avisos' => 180,

    // Lista de la mañana
    'lista_desde' => '07:00',

    'lista_hasta' => '12:00',

    'segundos_entre_reenvios' => 30,

    // Mailpit, no sale a internet
    'correo_de_prueba' => 'correo',

    // Sin https el navegador no puede
    'cifrar_historial' => (bool) env('CIFRAR_HISTORIAL', true),

    // Logo, fuera de Git
    'marca' => base_path((string) env('MARCA_CARPETA', 'storage/app/marca')),

];
