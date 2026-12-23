<?php

namespace App\Services;

use App\Models\Cita;
use App\Models\Horario;
use App\Models\Odontologo;
use App\Support\Fecha;
use Illuminate\Support\Collection;

class Consultorio
{
    private const DIAS = [1 => 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

    public function odontologo(): ?Odontologo
    {
        return Odontologo::whereRelation('user', 'suspendida_en', null)->orderBy('id')->first();
    }

    /**
     * @return array{telefono: string|null, whatsapp: string|null, direccion: string|null}
     */
    public function contacto(): array
    {
        return [
            'telefono' => $this->dato('telefono'),
            'whatsapp' => $this->numeroWhatsapp() === null ? null : 'https://wa.me/'.$this->numeroWhatsapp(),
            'direccion' => $this->dato('direccion'),
        ];
    }

    public function whatsappDe(Cita $cita): ?string
    {
        $numero = $this->numeroWhatsapp();

        return $numero === null ? null : "https://wa.me/{$numero}?text=".rawurlencode(
            "Hola, reservé {$cita->servicio->nombre} para el ".Fecha::larga($cita->inicio).', a las '.Fecha::hora($cita->inicio).'.',
        );
    }

    /**
     * @return list<array{dia: string, tramos: list<array{desde: string, hasta: string}>}>
     */
    public function semana(Odontologo $odontologo): array
    {
        /** @var Collection<int, Collection<int, Horario>> $horarios */
        $horarios = $odontologo->horarios()->orderBy('desde')->get()->groupBy('dia');
        $semana = [];

        foreach (self::DIAS as $numero => $nombre) {
            $tramos = [];

            foreach ($horarios->get($numero, []) as $horario) {
                $tramos[] = ['desde' => substr($horario->desde, 0, 5), 'hasta' => substr($horario->hasta, 0, 5)];
            }

            $semana[] = ['dia' => $nombre, 'tramos' => $tramos];
        }

        return $semana;
    }

    /**
     * @param  list<array{dia: string, tramos: list<array{desde: string, hasta: string}>}>  $semana
     * @return list<array{dias: string, horas: string}>
     */
    public function resumen(array $semana): array
    {
        $grupos = [];

        foreach ($semana as $i => ['dia' => $dia, 'tramos' => $tramos]) {
            $anterior = array_key_last($grupos);

            if ($tramos === []) {
                continue;
            }

            if ($anterior !== null && $grupos[$anterior]['tramos'] === $tramos && $grupos[$anterior]['ultimo'] === $i - 1) {
                $grupos[$anterior]['dias'][] = $dia;
                $grupos[$anterior]['ultimo'] = $i;
            } else {
                $grupos[] = ['dias' => [$dia], 'tramos' => $tramos, 'ultimo' => $i];
            }
        }

        return array_map(fn (array $grupo): array => [
            'dias' => match (count($grupo['dias'])) {
                1 => $grupo['dias'][0],
                2 => $grupo['dias'][0].' y '.mb_strtolower($grupo['dias'][1]),
                default => $grupo['dias'][0].' a '.mb_strtolower(end($grupo['dias'])),
            },
            'horas' => implode(' y ', array_map(fn (array $t): string => "{$t['desde']} a {$t['hasta']}", $grupo['tramos'])),
        ], $grupos);
    }

    private function numeroWhatsapp(): ?string
    {
        return preg_replace('/\D+/', '', (string) $this->dato('whatsapp')) ?: null;
    }

    private function dato(string $clave): ?string
    {
        $valor = config("vidadent.{$clave}");

        return is_scalar($valor) && trim((string) $valor) !== '' ? trim((string) $valor) : null;
    }
}
