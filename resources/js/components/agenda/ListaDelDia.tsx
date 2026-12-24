import { Link } from '@inertiajs/react';
import { useState } from 'react';
import type { Ahora, Bloqueo, CitaConDia, Dia } from '@/lib/agenda';
import { estados, hora, nombreDelDia } from '@/lib/agenda';
import { mayuscula } from '@/lib/citas';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type PropsFila = {
    cita: CitaConDia & { porResolver?: boolean };
    ahora: Ahora;
    elegida: boolean;
    conDia?: boolean;
    nueva?: boolean;
};

const columnas =
    'grid-cols-[4.75rem_minmax(0,1fr)_auto] gap-x-3 lg:grid-cols-[7rem_minmax(0,1fr)_auto] lg:gap-x-5';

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

function marca(
    { cita, nueva }: PropsFila,
    paso: boolean,
): { texto: string; urge?: boolean } | null {
    if (cita.porResolver) {
        return { texto: 'Por resolver', urge: true };
    }

    if (cita.estado !== 'reservada') {
        return { texto: estados[cita.estado] };
    }

    return nueva
        ? { texto: 'Nueva' }
        : paso
          ? { texto: 'Falta marcar', urge: true }
          : null;
}

export function FilaCita(props: PropsFila) {
    const { cita, ahora, elegida, conDia, nueva } = props;
    const paso =
        cita.dia < ahora.fecha ||
        (cita.dia === ahora.fecha && cita.fin <= ahora.minuto);
    const estado = marca(props, paso);
    const apagada = !elegida && (paso || cita.estado !== 'reservada');

    return (
        <Link
            href={agenda({ query: { dia: cita.dia, cita: cita.id } })}
            preserveState
            preserveScroll={() =>
                window.matchMedia('(min-width: 64rem)').matches
            }
            aria-current={elegida ? 'true' : undefined}
            className={cn('fila', columnas, nueva && 'cita-nueva')}
        >
            <span
                className={cn(
                    'text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular-nums lg:text-[2.5rem]',
                    apagada && 'text-tenue',
                    cita.estado === 'cancelada' && 'line-through',
                )}
            >
                {hora(cita.inicio)}
            </span>
            <span className="min-w-0">
                <span
                    className={cn(
                        'line-clamp-2 text-xl leading-tight font-semibold tracking-[-0.015em] break-words lg:text-[1.6875rem] lg:leading-[1.15]',
                        apagada && 'text-tenue',
                    )}
                >
                    {cita.paciente}
                </span>
                <span
                    className={cn(
                        'block truncate lg:text-[1.1875rem]',
                        elegida ? 'text-blanco' : 'text-suave',
                    )}
                >
                    {conDia &&
                        `${mayuscula(nombreDelDia(cita.dia, ahora.fecha))}, `}
                    {cita.servicio}
                </span>
            </span>
            {estado && (
                <span
                    className={cn(
                        'max-w-20 text-right text-base leading-tight font-semibold lg:max-w-none lg:text-lg',
                        estado.urge && !elegida && 'text-alerta',
                    )}
                >
                    {estado.texto}
                </span>
            )}
        </Link>
    );
}

export function FilaBloqueo({ bloqueo }: { bloqueo: Bloqueo }) {
    const entero = bloqueo.inicio <= 0 && bloqueo.fin >= 1440;

    return (
        <p className={cn('fila rayado', !entero && columnas)}>
            {!entero && (
                <span className="text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular-nums lg:text-[2.5rem]">
                    {hora(bloqueo.inicio)}
                </span>
            )}
            <span className={cn('min-w-0', !entero && 'col-span-2')}>
                <span className="line-clamp-2 text-xl leading-tight font-semibold break-words lg:text-[1.6875rem]">
                    {bloqueo.motivo ?? 'Bloqueado'}
                </span>
                <span className="block text-suave tabular-nums lg:text-[1.1875rem]">
                    {entero ? 'Todo el día' : `Hasta las ${hora(bloqueo.fin)}`}
                </span>
            </span>
        </p>
    );
}
