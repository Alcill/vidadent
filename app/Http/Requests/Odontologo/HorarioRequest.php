<?php

namespace App\Http\Requests\Odontologo;

use App\Models\Odontologo;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class HorarioRequest extends FormRequest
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
        return [
            'tramos' => ['present', 'array', 'max:70'],
            'tramos.*' => ['array:dia,desde,hasta'],
            'tramos.*.dia' => ['required', 'integer', 'between:1,7'],
            'tramos.*.desde' => ['required', 'string', self::MEDIA_HORA],
            'tramos.*.hasta' => ['required', 'string', self::MEDIA_HORA],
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
            if ($validador->errors()->isNotEmpty()) {
                return;
            }

            foreach (collect($this->tramos())->sortBy('desde')->groupBy('dia') as $dia => $tramos) {
                $anterior = null;

                foreach ($tramos as $tramo) {
                    if ($tramo['desde'] >= $tramo['hasta']) {
                        $validador->errors()->add("dia_{$dia}", 'La hora de cierre tiene que ser después de la de inicio.');
                    } elseif ($anterior !== null && $tramo['desde'] < $anterior) {
                        $validador->errors()->add("dia_{$dia}", 'Dos tramos de este día se cruzan.');
                    }

                    $anterior = max($anterior, $tramo['hasta']);
                }
            }
        }];
    }

    public function odontologo(): Odontologo
    {
        return $this->user()->odontologo ?? abort(403);
    }

    /**
     * @return list<array{dia: int, desde: string, hasta: string}>
     */
    public function tramos(): array
    {
        return array_values(array_map(fn (array $tramo): array => [
            'dia' => (int) $tramo['dia'],
            'desde' => (string) $tramo['desde'],
            'hasta' => (string) $tramo['hasta'],
        ], $this->array('tramos')));
    }

    /**
     * @return list<int>
     */
    public function confirmadas(): array
    {
        return array_values(array_map(intval(...), $this->array('confirmadas')));
    }
}
