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

    // Logo, fuera de Git
    'marca' => base_path((string) env('MARCA_CARPETA', 'storage/app/marca')),

];
