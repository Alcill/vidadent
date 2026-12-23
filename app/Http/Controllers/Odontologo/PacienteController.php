<?php

namespace App\Http\Controllers\Odontologo;

use App\Http\Controllers\Controller;
use App\Http\Resources\FichaResource;
use App\Models\Paciente;
use App\Services\BuscadorDePacientes;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PacienteController extends Controller
{
    public function __invoke(Request $request, BuscadorDePacientes $buscador): JsonResponse
    {
        Gate::authorize('viewAny', Paciente::class);

        ['busca' => $busca] = $request->validate(['busca' => ['required', 'string', 'min:2', 'max:100']]);

        return response()->json(['fichas' => $buscador->buscar($busca)->map(FichaResource::desde(...))]);
    }
}
