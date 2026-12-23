<?php

namespace App\Http\Requests\Odontologo;

use App\Models\Servicio;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class ServicioRequest extends FormRequest
{
    public function authorize(): bool
    {
        $servicio = $this->route('servicio');

        return $servicio instanceof Servicio
            ? $this->user()?->can('update', $servicio) ?? false
            : $this->user()?->can('create', Servicio::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $nombre = $this->input('nombre');
        $precio = $this->input('precio');

        $this->merge([
            'nombre' => is_string($nombre) ? Str::squish($nombre) : $nombre,
            'precio' => is_string($precio) && trim($precio) !== '' ? str_replace(',', '.', trim($precio)) : null,
        ]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:80', $this->sinRepetir(...)],
            'duracion_minutos' => ['required', 'integer', 'between:30,240', 'multiple_of:30'],
            'precio' => ['nullable', 'decimal:0,2', 'min:0', 'max:99999.99'],
        ];
    }

    private function sinRepetir(string $campo, mixed $nombre, Closure $fallar): void
    {
        $servicio = $this->route('servicio');
        $propio = $servicio instanceof Servicio ? $servicio->id : null;

        $repetido = Servicio::whereRaw('lower(nombre) = lower(?)', [is_string($nombre) ? $nombre : ''])
            ->whereKeyNot($propio ?? 0)
            ->exists();

        if ($repetido) {
            $fallar('Ya existe un servicio con ese nombre.');
        }
    }
}
