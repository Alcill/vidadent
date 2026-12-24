import { Link, router } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import Almanaque from '@/components/Almanaque';
import type { Cerrados } from '@/lib/calendario';
import { PRIMERA, sumarDias, ULTIMA } from '@/lib/calendario';

type Props = {
    fecha: string;
    hoy: string;
    cerrados: Cerrados;
    salto: 1 | 7;
    url: (dia: string) => string;
};

const BOTON = 'ir-a-una-fecha';

export default function IrAFecha({ fecha, hoy, cerrados, salto, url }: Props) {
    const que = salto === 1 ? 'Día' : 'Semana';
    const boton = useRef<HTMLButtonElement>(null);
    const [abierto, setAbierto] = useState(false);

    const ir = (dia: string) => {
        setAbierto(false);

        if (dia === fecha) {
            return;
        }

        // La página nueva trae otro botón
        router.visit(url(dia), {
            onSuccess: () =>
                requestAnimationFrame(() =>
                    document
                        .getElementById(BOTON)
                        ?.focus({ preventScroll: true }),
                ),
        });
    };

    return (
        <div className="flex gap-2">
            <Link
                href={url(sumarDias(fecha, -salto))}
                aria-label={`${que} anterior`}
                className="redondo"
            >
                <ChevronLeft className="size-6" aria-hidden />
            </Link>
            <Link
                href={url(sumarDias(fecha, salto))}
                aria-label={`${que} siguiente`}
                className="redondo"
            >
                <ChevronRight className="size-6" aria-hidden />
            </Link>
            <button
                ref={boton}
                id={BOTON}
                type="button"
                aria-label="Ir a una fecha"
                aria-haspopup="dialog"
                aria-expanded={abierto}
                onClick={() => setAbierto(true)}
                className="redondo"
            >
                <CalendarDays className="size-5.5" aria-hidden />
            </button>
            {abierto && (
                <Almanaque
                    boton={boton}
                    elegido={fecha}
                    hoy={hoy}
                    cerrados={cerrados}
                    min={PRIMERA}
                    max={ULTIMA}
                    onCerrar={() => setAbierto(false)}
                    onElegir={ir}
                />
            )}
        </div>
    );
}
