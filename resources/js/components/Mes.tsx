import type { KeyboardEvent } from 'react';
import { useRef } from 'react';
import { flushSync } from 'react-dom';
import {
    acotar,
    diaDeLaSemana,
    diasDelMes,
    saltos,
    sumarDias,
    sumarMeses,
} from '@/lib/calendario';
import { diaLargo, partesDelDia } from '@/lib/citas';

type Detalle = {
    dice?: (string | false | undefined)[];
    datos?: Record<`data-${string}`, string | undefined>;
};

type Props = {
    className: string;
    cursor: string;
    hoy: string;
    min: string;
    max: string;
    detalle: (fecha: string) => Detalle;
    elegido: (fecha: string) => boolean;
    onCursor: (fecha: string) => void;
    onElegir: (fecha: string) => void;
};

const semana = [
    ['Lun', 'lunes'],
    ['Mar', 'martes'],
    ['Mié', 'miércoles'],
    ['Jue', 'jueves'],
    ['Vie', 'viernes'],
    ['Sáb', 'sábado'],
    ['Dom', 'domingo'],
];

export function filasDelMes(fecha: string): number {
    const dias = diasDelMes(fecha);

    return Math.max(
        5,
        Math.ceil((diaDeLaSemana(dias[0]) - 1 + dias.length) / 7),
    );
}

export default function Mes({
    className,
    cursor,
    hoy,
    min,
    max,
    detalle,
    elegido,
    onCursor,
    onElegir,
}: Props) {
    const tabla = useRef<HTMLTableElement>(null);
    const dias = diasDelMes(cursor);
    const hueco = diaDeLaSemana(dias[0]) - 1;
    const { ano } = partesDelDia(cursor);

    const moverCon = (evento: KeyboardEvent) => {
        const lugar = diaDeLaSemana(cursor);
        const destino = saltos[evento.key]
            ? sumarDias(cursor, saltos[evento.key])
            : {
                  Home: sumarDias(cursor, 1 - lugar),
                  End: sumarDias(cursor, 7 - lugar),
                  PageUp: sumarMeses(cursor, -1),
                  PageDown: sumarMeses(cursor, 1),
              }[evento.key];

        if (!destino) {
            return;
        }

        evento.preventDefault();
        flushSync(() => onCursor(acotar(destino, min, max)));
        tabla.current
            ?.querySelector<HTMLElement>('[data-cursor]')
            ?.focus({ preventScroll: true });
    };

    return (
        <table ref={tabla} className={className} onKeyDown={moverCon}>
            <thead>
                <tr>
                    {semana.map(([corto, largo]) => (
                        <th key={largo} scope="col" abbr={largo}>
                            {corto}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {Array.from({ length: filasDelMes(cursor) }, (_, fila) => (
                    <tr key={fila}>
                        {semana.map(([, largo], columna) => {
                            const fecha = dias[fila * 7 + columna - hueco];

                            if (!fecha) {
                                return <td key={largo} />;
                            }

                            const { dice = [], datos } = detalle(fecha);

                            return (
                                <td key={largo}>
                                    <button
                                        type="button"
                                        disabled={fecha < min || fecha > max}
                                        tabIndex={fecha === cursor ? 0 : -1}
                                        data-cursor={
                                            fecha === cursor ? '' : undefined
                                        }
                                        {...datos}
                                        aria-label={[
                                            `${diaLargo(fecha)} de ${ano}`,
                                            fecha === hoy && 'hoy',
                                            ...dice,
                                        ]
                                            .filter(Boolean)
                                            .join(', ')}
                                        aria-current={
                                            fecha === hoy ? 'date' : undefined
                                        }
                                        aria-pressed={elegido(fecha)}
                                        onClick={() => onElegir(fecha)}
                                    >
                                        {Number(fecha.slice(8))}
                                    </button>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
