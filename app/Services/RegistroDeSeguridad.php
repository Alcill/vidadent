<?php

namespace App\Services;

use App\Enums\TipoEvento;
use App\Models\EventoSeguridad;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class RegistroDeSeguridad
{
    public function anotar(TipoEvento $tipo, ?User $user = null, ?string $ip = null): void
    {
        try {
            DB::transaction(fn () => EventoSeguridad::forceCreate([
                'tipo' => $tipo,
                'user_id' => $user?->id,
                'ip' => $ip,
                'creado_en' => now(),
            ]));
        } catch (Throwable $e) {
            report($e);
        }
    }

    public function anotarLimite(string $lugar, ?User $user, ?string $ip, TipoEvento $tipo = TipoEvento::LimiteAlcanzado): void
    {
        try {
            $esNuevo = Cache::add("limite-anotado:{$lugar}|{$ip}|{$user?->id}", true, 60);
        } catch (Throwable $e) {
            report($e);
            $esNuevo = true;
        }

        if ($esNuevo) {
            $this->anotar($tipo, $user, $ip);
        }
    }
}
