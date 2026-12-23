<?php

namespace App\Http\Requests\Odontologo;

use App\Models\Paciente;
use App\Models\Servicio;
use App\Rules\Telefono;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AnotarRequest extends HoraRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Paciente::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $nombre = $this->input('nombre');

        $this->merge(['nombre' => is_string($nombre) ? Str::squish($nombre) : null]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $fichaNueva = Rule::excludeIf($this->filled('paciente'));

        return [
            ...parent::rules(),
            'servicio' => ['required', 'integer', Rule::exists(Servicio::class, 'id')->where('activo', true)],
            'paciente' => ['nullable', 'integer', Rule::exists(Paciente::class, 'id')],
            'nombre' => [$fichaNueva, 'required', 'string', 'max:255'],
            'telefono' => [$fichaNueva, 'required', 'string', new Telefono],
            'aunque_se_repita' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [...parent::messages(), 'servicio.*' => 'Elige un servicio.', 'paciente.*' => 'Elige un paciente.'];
    }

    public function servicio(): Servicio
    {
        return Servicio::findOrFail($this->integer('servicio'));
    }

    public function paciente(): ?Paciente
    {
        return $this->filled('paciente') ? Paciente::findOrFail($this->integer('paciente')) : null;
    }

    public function telefono(): string
    {
        return (string) Telefono::normalizar($this->input('telefono'));
    }
}
