import { Minus, Plus } from 'lucide-react';
import { duracion, duracionCorta } from '@/lib/citas';
import { cn } from '@/lib/utils';

type Props = {
    nombre: string;
    minutos: number;
    onCambiar: (minutos: number) => void;
};

const PASO = 30;
const MENOS = 30;
const MAS = 240;

export default function Tiempo({ nombre, minutos, onCambiar }: Props) {
    const tope = { menos: minutos <= MENOS, mas: minutos >= MAS };

    return (
        <div role="group" aria-label={`Tiempo, ${nombre}`} className="tiempo">
            <button
                type="button"
                aria-label={`Menos tiempo, ${nombre}`}
                aria-disabled={tope.menos}
                onClick={() => !tope.menos && onCambiar(minutos - PASO)}
                className={cn('redondo', tope.menos && 'opacity-35')}
            >
                <Minus className="size-5" aria-hidden />
            </button>
            <span aria-hidden>{duracionCorta(minutos)}</span>
            <span aria-live="polite" className="sr-only">
                {duracion(minutos)}
            </span>
            <button
                type="button"
                aria-label={`Más tiempo, ${nombre}`}
                aria-disabled={tope.mas}
                onClick={() => !tope.mas && onCambiar(minutos + PASO)}
                className={cn('redondo', tope.mas && 'opacity-35')}
            >
                <Plus className="size-5" aria-hidden />
            </button>
        </div>
    );
}
