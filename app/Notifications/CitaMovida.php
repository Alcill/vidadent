<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Support\Fecha;
use Carbon\CarbonImmutable;
use Illuminate\Notifications\Messages\MailMessage;

class CitaMovida extends CitaConfirmada
{
    public function __construct(Cita $cita, string $enlace, public readonly CarbonImmutable $antes)
    {
        parent::__construct($cita, $enlace);
    }

    public function toMail(object $notifiable): MailMessage
    {
        return $this->conEnlace('Tu cita cambió de hora', [
            'Era el '.Fecha::larga($this->antes).', a las '.Fecha::hora($this->antes).'. Ahora es esta.',
        ]);
    }
}
