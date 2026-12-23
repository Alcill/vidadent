<?php

return [

    'zona_horaria' => 'America/La_Paz',

    'dias_minimo' => 1,

    'dias_maximo' => 60,

    'minutos_entre_inicios' => 30,

    'horas_para_cancelar' => 24,

    'citas_pendientes' => 2,

    'codigo_minutos' => 10,

    'codigo_intentos' => 5,

    'codigo_segundos_reenvio' => 60,

    'codigos_por_hora' => 5,

    'telefono' => env('CONSULTORIO_TELEFONO'),

    'whatsapp' => env('CONSULTORIO_WHATSAPP'),

    'direccion' => env('CONSULTORIO_DIRECCION'),

    'dias_eventos_seguridad' => 180,

];
