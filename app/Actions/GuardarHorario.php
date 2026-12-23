<?php

namespace App\Actions;

use App\Models\Odontologo;
use App\Services\ChoquesDeAgenda;
use Illuminate\Support\Facades\DB;

class GuardarHorario
{
    public function __construct(private ChoquesDeAgenda $choques) {}

    /**
     * @param  list<array{dia: int, desde: string, hasta: string}>  $tramos
     * @param  list<int>  $confirmadas
     */
    public function handle(Odontologo $odontologo, array $tramos, array $confirmadas = []): void
    {
        DB::transaction(function () use ($odontologo, $tramos, $confirmadas): void {
            Odontologo::whereKey($odontologo->id)->lockForUpdate()->firstOrFail();

            $this->choques->comprobarHorario($odontologo, $tramos, $confirmadas);

            $odontologo->horarios()->delete();
            $odontologo->horarios()->createMany($tramos);
        });
    }
}
