<?php

namespace App\Actions;

use App\Models\Bloqueo;
use App\Models\Odontologo;
use App\Services\ChoquesDeAgenda;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class CrearBloqueo
{
    public function __construct(private ChoquesDeAgenda $choques) {}

    /**
     * @param  list<int>  $confirmadas
     */
    public function handle(Odontologo $odontologo, CarbonImmutable $inicio, CarbonImmutable $fin, ?string $motivo, array $confirmadas = []): Bloqueo
    {
        return DB::transaction(function () use ($odontologo, $inicio, $fin, $motivo, $confirmadas): Bloqueo {
            Odontologo::whereKey($odontologo->id)->lockForUpdate()->firstOrFail();

            $this->choques->comprobarBloqueo($odontologo, $inicio, $fin, $confirmadas);

            return $odontologo->bloqueos()->create(['inicio' => $inicio, 'fin' => $fin, 'motivo' => $motivo]);
        });
    }
}
