import { ChevronLeft, ChevronRight } from 'lucide-react';
import { acotar, diasDelMes, sumarMeses } from '@/lib/calendario';
import { cn } from '@/lib/utils';

type Props = {
    cursor: string;
    min: string;
    max: string;
    onCursor: (fecha: string) => void;
};

export default function FlechasDeMes({ cursor, min, max, onCursor }: Props) {
    const dias = diasDelMes(cursor);

    return [
        {
            texto: 'Mes anterior',
            meses: -1,
            Icono: ChevronLeft,
            hay: dias[0] > min,
        },
        {
            texto: 'Mes siguiente',
            meses: 1,
            Icono: ChevronRight,
            hay: dias[dias.length - 1] < max,
        },
    ].map(({ texto, meses, Icono, hay }) => (
        <button
            key={texto}
            type="button"
            aria-label={texto}
            aria-disabled={!hay}
            className={cn('redondo', !hay && 'opacity-35')}
            onClick={() =>
                hay && onCursor(acotar(sumarMeses(cursor, meses), min, max))
            }
        >
            <Icono className="size-6" aria-hidden />
        </button>
    ));
}
