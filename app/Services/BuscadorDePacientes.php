<?php

namespace App\Services;

use App\Models\Paciente;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class BuscadorDePacientes
{
    private const MAXIMO = 10;

    private const SIN_TILDES = "translate(lower(nombre), 'áéíóúüñ', 'aeiouun')";

    /**
     * @return Collection<int, Paciente>
     */
    public function buscar(string $texto): Collection
    {
        $texto = trim($texto);

        if (mb_strlen($texto) < 2) {
            return new Collection;
        }

        $digitos = (string) preg_replace('/\D+/', '', $texto);
        $esTelefono = $digitos !== '' && preg_match('/^[\d\s().+-]+$/D', $texto) === 1;

        return Paciente::query()
            ->when(
                $esTelefono,
                fn (Builder $c) => $c->whereLike('telefono', "%{$digitos}%"),
                fn (Builder $c) => $this->porNombre($c, $texto),
            )
            ->orderBy('nombre')
            ->orderBy('id')
            ->limit(self::MAXIMO)
            ->get();
    }

    /**
     * @param  Builder<Paciente>  $consulta
     */
    private function porNombre(Builder $consulta, string $texto): void
    {
        foreach (explode(' ', Str::squish(strtr(Str::lower($texto), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']))) as $palabra) {
            $consulta->whereRaw(self::SIN_TILDES.' like ?', ['%'.addcslashes($palabra, '%_\\').'%']);
        }
    }
}
