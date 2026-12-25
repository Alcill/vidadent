import { Link } from '@inertiajs/react';
import type { RefObject } from 'react';
import { useLayoutEffect, useState } from 'react';
import type { Ahora, Bloqueo, CitaConDia, Dia } from '@/lib/agenda';
import { diaCorto, estadoDe, hora } from '@/lib/agenda';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type PropsFila = {
    cita: CitaConDia & { porResolver?: boolean };
    ahora: Ahora;
    elegida: boolean;
    conDia?: boolean;
    nueva?: boolean;
};

export function useNuevas({ fecha, citas }: Dia): number[] {
    const ids = citas.map(({ id }) => id);
    const [vistas, setVistas] = useState({
        fecha,
        ids,
        nuevas: [] as number[],
    });

    if (vistas.fecha !== fecha) {
        setVistas({ fecha, ids, nuevas: [] });

        return [];
    }

    const llegaron = ids.filter((id) => !vistas.ids.includes(id));

    if (llegaron.length > 0) {
        setVistas({
            fecha,
            ids: [...vistas.ids, ...llegaron],
            nuevas: llegaron,
        });
    }

    return vistas.nuevas;
}

/**
 * Pasa el servicio debajo del nombre cuando no entran en una línea.
 */
export function useServicioDebajo(lista: RefObject<HTMLUListElement | null>) {
    useLayoutEffect(() => {
        const ul = lista.current;

        if (!ul) {
            return;
        }

        const medir = () => {
            const filas = [...ul.querySelectorAll('.fila-cita')];
            filas.forEach((fila) => fila.removeAttribute('data-debajo'));
            const cortadas = filas.filter((fila) => {
                const nombre = fila.querySelector('.fila-nombre')!;

                return nombre.scrollWidth > nombre.clientWidth;
            });
            cortadas.forEach((fila) => fila.setAttribute('data-debajo', ''));
        };
        const observador = new ResizeObserver(medir);

        medir();
        observador.observe(ul);
        document.fonts.addEventListener('loadingdone', medir);

        return () => {
            observador.disconnect();
            document.fonts.removeEventListener('loadingdone', medir);
        };
    });
}

export function FilaCita({ cita, ahora, elegida, conDia, nueva }: PropsFila) {
    const paso =
        cita.dia < ahora.fecha ||
        (cita.dia === ahora.fecha && cita.fin <= ahora.minuto);
    const urge = cita.porResolver || (paso && cita.estado === 'reservada');
    const estado =
        urge || cita.estado !== 'reservada'
            ? estadoDe(cita, paso)
            : nueva && 'Nueva';

    return (
        <Link
            href={agenda({ query: { dia: cita.dia, cita: cita.id } })}
            preserveState
            preserveScroll={() =>
                window.matchMedia('(min-width: 64rem)').matches
            }
            aria-current={elegida ? 'true' : undefined}
            className={cn('fila fila-cita', nueva && 'cita-nueva')}
            data-apagada={
                (!elegida && (paso || cita.estado !== 'reservada')) || undefined
            }
        >
            <span
                className={cn(
                    'fila-hora',
                    cita.estado === 'cancelada' && 'line-through',
                )}
            >
                {hora(cita.inicio)}
            </span>
            <span className="fila-nombre">{cita.paciente}</span>
            <span className="fila-servicio">
                {conDia && `${diaCorto(cita.dia, ahora.fecha)}, `}
                {cita.servicio}
            </span>
            {estado && (
                <span
                    className={cn(
                        'fila-estado',
                        urge && !elegida && 'text-alerta',
                    )}
                >
                    {estado}
                </span>
            )}
        </Link>
    );
}

export function FilaBloqueo({ bloqueo }: { bloqueo: Bloqueo }) {
    const entero = bloqueo.inicio <= 0 && bloqueo.fin >= 1440;

    return (
        <p className="fila fila-cita rayado">
            {!entero && (
                <span className="fila-hora">{hora(bloqueo.inicio)}</span>
            )}
            <span className="fila-nombre">{bloqueo.motivo ?? 'Bloqueado'}</span>
            <span className="fila-servicio">
                {entero ? 'Todo el día' : `Hasta las ${hora(bloqueo.fin)}`}
            </span>
        </p>
    );
}
