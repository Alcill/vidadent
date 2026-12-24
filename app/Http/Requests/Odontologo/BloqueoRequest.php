<?php

namespace App\Http\Requests\Odontologo;

use App\Models\Odontologo;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class BloqueoRequest extends FormRequest
{
    private const MEDIA_HORA = 'regex:/^([01]\d|2[0-3]):(00|30)$/';

    public function authorize(): bool
    {
        return $this->user()?->can('gestionarHorario', $this->odontologo()) ?? false;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $porHoras = Rule::excludeIf($this->input('tipo') !== 'horas');

        return [
            'tipo' => ['required', Rule::in(['horas', 'dia', 'dias'])],
            'fecha' => ['required', 'date_format:Y-m-d', 'after_or_equal:'.Fecha::hoy()->toDateString()],
            'ultima_fecha' => [Rule::excludeIf($this->input('tipo') !== 'dias'), 'required', 'date_format:Y-m-d', 'after_or_equal:fecha'],
            'desde' => [$porHoras, 'required', 'string', self::MEDIA_HORA],
            'hasta' => [$porHoras, 'required', 'string', self::MEDIA_HORA],
            'motivo' => ['nullable', 'string', 'max:120'],
            'confirmadas' => ['array'],
            'confirmadas.*' => ['integer'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [function (Validator $validador): void {
            if ($validador->errors()->isNotEmpty() || $this->input('tipo') !== 'horas') {
                return;
            }

            if ($this->fin() <= $this->inicio()) {
                $validador->errors()->add('hasta', 'La hora final tiene que ser después de la inicial.');
            } elseif ($this->fin() <= now()) {
                $validador->errors()->add('hasta', 'Esas horas ya pasaron.');
            }
        }];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fecha.date_format' => 'Escribe la fecha así, 25/12/2026.',
            'ultima_fecha.date_format' => 'Escribe la fecha así, 25/12/2026.',
            'fecha.after_or_equal' => 'Elige hoy o una fecha futura.',
            'ultima_fecha.after_or_equal' => 'El último día no puede ser antes del primero.',
        ];
    }

    public function odontologo(): Odontologo
    {
        return $this->user()->odontologo ?? abort(403);
    }

    public function inicio(): CarbonImmutable
    {
        $dia = Fecha::dia($this->string('fecha')->value());

        return $this->input('tipo') === 'horas'
            ? $dia->setTimeFromTimeString($this->string('desde')->value())
            : $dia;
    }

    public function fin(): CarbonImmutable
    {
        return match ($this->input('tipo')) {
            'horas' => Fecha::dia($this->string('fecha')->value())->setTimeFromTimeString($this->string('hasta')->value()),
            'dias' => Fecha::dia($this->string('ultima_fecha')->value())->addDay(),
            default => $this->inicio()->addDay(),
        };
    }

    /**
     * @return list<int>
     */
    public function confirmadas(): array
    {
        return array_values(array_map(intval(...), $this->array('confirmadas')));
    }
}
