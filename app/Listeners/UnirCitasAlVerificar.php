<?php

namespace App\Listeners;

use App\Actions\UnirCitasPorCorreo;
use App\Models\User;
use Illuminate\Auth\Events\Verified;

class UnirCitasAlVerificar
{
    public function __construct(private UnirCitasPorCorreo $unir) {}

    public function handle(Verified $event): void
    {
        if ($event->user instanceof User) {
            $this->unir->handle($event->user);
        }
    }
}
