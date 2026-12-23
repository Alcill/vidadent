<?php

namespace App\Listeners;

use App\Models\User;
use Illuminate\Auth\Events\Login;

class GuardarVersionDeSesion
{
    public function handle(Login $event): void
    {
        if ($event->user instanceof User) {
            session()->put('sesiones_version', $event->user->sesiones_version);
        }
    }
}
