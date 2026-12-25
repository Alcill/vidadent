<?php

namespace App\Jobs;

use App\Services\CarteroDeAvisos;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class EnviarAviso implements ShouldQueue
{
    use Queueable;

    /**
     * El primero y tres reintentos.
     */
    public int $tries = 4;

    public int $timeout = 60;

    public function __construct(public readonly int $aviso) {}

    /** @return list<int> */
    public function backoff(): array
    {
        return [60, 300, 900];
    }

    public function handle(CarteroDeAvisos $cartero): void
    {
        $cartero->enviar($this->aviso);
    }
}
