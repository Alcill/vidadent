<?php

namespace App\Http\Responses;

use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LogoutResponse;
use Laravel\Fortify\Fortify;

class SesionCerrada implements LogoutResponse
{
    public function toResponse($request): RedirectResponse
    {
        Inertia::clearHistory();

        return redirect(Fortify::redirects('logout', '/'));
    }
}
