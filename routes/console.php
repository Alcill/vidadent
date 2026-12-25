<?php

use Illuminate\Support\Facades\Schedule;

Schedule::timezone(config()->string('vidadent.zona_horaria'))->group(function () {
    Schedule::command('vidadent:lista-de-hoy')
        ->everyMinute()
        ->between(config()->string('vidadent.lista_desde'), config()->string('vidadent.lista_hasta'));
    Schedule::command('vidadent:borrar-eventos')->dailyAt('09:30');
    Schedule::command('vidadent:borrar-avisos')->dailyAt('09:35');
});
