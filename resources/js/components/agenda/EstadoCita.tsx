import { Check, TriangleAlert, X } from 'lucide-react';
import type { Estado } from '@/lib/agenda';

type Props = { estado: Estado; porResolver?: boolean; sinMarcar?: boolean };

const textos: Record<Estado, string> = {
    reservada: 'Reservada',
    atendida: 'Atendida',
    cancelada: 'Cancelada',
    no_asistio: 'No asistió',
};

export default function EstadoCita({
    estado,
    porResolver = false,
    sinMarcar = false,
}: Props) {
    const Icono = porResolver
        ? TriangleAlert
        : { atendida: Check, no_asistio: X, cancelada: X, reservada: null }[
              estado
          ];

    return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
            {Icono && (
                <Icono
                    className="size-4 shrink-0"
                    strokeWidth={2.75}
                    aria-hidden
                />
            )}
            {porResolver
                ? 'Por resolver'
                : sinMarcar
                  ? 'Falta marcar'
                  : textos[estado]}
        </span>
    );
}
