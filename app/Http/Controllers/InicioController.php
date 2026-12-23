<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;

class InicioController extends Controller
{
    public function __invoke(#[CurrentUser] User $user): RedirectResponse
    {
        session()->reflash();

        return to_route($user->rol->rutaInicio());
    }
}
