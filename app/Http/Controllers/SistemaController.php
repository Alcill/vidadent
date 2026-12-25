<?php

namespace App\Http\Controllers;

use App\Enums\TipoAviso;
use App\Exceptions\ReenvioRechazado;
use App\Http\Resources\AvisoResource;
use App\Models\Aviso;
use App\Models\User;
use App\Services\AvisosDelOdontologo;
use App\Services\Consultorio;
use App\Support\DestinoDeCorreo;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SistemaController extends Controller
{
    public function show(Consultorio $consultorio, AvisosDelOdontologo $avisos): Response
    {
        $odontologo = $consultorio->odontologo();

        return Inertia::render('sistema', [
            'destino' => $odontologo === null ? null : DestinoDeCorreo::tapado($odontologo->correoDeAvisos()),
            'reenvio' => $this->ultimo(TipoAviso::ListaReenviada),
            'lista' => $this->ultimo(TipoAviso::Lista),
            'espera' => $avisos->segundosParaReenviar(),
        ]);
    }

    public function reenviar(#[CurrentUser] User $user, AvisosDelOdontologo $avisos): RedirectResponse
    {
        try {
            $avisos->reenviarLista($user);
        } catch (ReenvioRechazado $e) {
            return to_route('sistema')->withErrors(['lista' => $e->getMessage()]);
        }

        return to_route('sistema');
    }

    /**
     * @return array<string, mixed>|null
     */
    private function ultimo(TipoAviso $tipo): ?array
    {
        $aviso = Aviso::where('tipo', $tipo)->orderByDesc('id')->first();

        return $aviso === null ? null : AvisoResource::desde($aviso);
    }
}
