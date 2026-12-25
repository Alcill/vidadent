<?php

namespace App\Notifications;

use App\Models\Cita;
use App\Support\Fecha;
use App\Support\MensajeDeWhatsapp;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

class ListaDeHoy extends Notification
{
    /**
     * @param  Collection<int, Cita>  $citas
     */
    public function __construct(public readonly Collection $citas, public readonly int $porResolver) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $total = $this->citas->count();
        $primera = Fecha::hora($this->citas->firstOrFail()->inicio);

        return (new MailMessage)
            ->subject($total === 1 ? "Hoy tienes 1 cita, a las {$primera}" : "Hoy tienes {$total} citas, la primera a las {$primera}")
            ->action('Abrir la agenda', route('agenda'))
            ->markdown('correos.lista', [
                'dia' => Fecha::local(now())->settings(['locale' => 'es'])->isoFormat('dddd D'),
                'porResolver' => $this->porResolver,
                'citas' => $this->citas->map(fn (Cita $cita): array => [
                    'hora' => Fecha::hora($cita->inicio),
                    'paciente' => $cita->paciente->nombre,
                    'servicio' => $cita->servicio->nombre,
                    'telefono' => $cita->paciente->telefono,
                    'numero' => preg_replace('/^\+591/', '', $cita->paciente->telefono),
                    'whatsapp' => $cita->porEmpezar() ? MensajeDeWhatsapp::recordatorio($cita) : null,
                ]),
            ]);
    }
}
