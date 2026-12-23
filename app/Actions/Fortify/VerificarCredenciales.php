<?php

namespace App\Actions\Fortify;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class VerificarCredenciales
{
    public function __invoke(Request $request): ?User
    {
        $user = User::where('email', $request->string('email')->lower()->value())->first();

        if ($user?->password === null || ! Hash::check($request->string('password')->value(), $user->password)) {
            return null;
        }

        if ($user->estaSuspendida()) {
            throw ValidationException::withMessages([
                'email' => 'Tu cuenta está suspendida. Comunícate con el consultorio.',
            ]);
        }

        return $user;
    }
}
