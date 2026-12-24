import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { KeyboardEvent, RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Cerrados } from '@/lib/calendario';
import {
    acotar,
    diaDeLaSemana,
    diasDelMes,
    estaCerrado,
    saltos,
    sumarDias,
    sumarMeses,
} from '@/lib/calendario';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import { cn } from '@/lib/utils';

type Props = {
    boton: RefObject<HTMLButtonElement | null>;
    elegido: string | null;
    hoy: string;
    cerrados: Cerrados;
    min: string;
    max: string;
    onElegir: (fecha: string) => void;
    onCerrar: () => void;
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

const BORDE = 8;

function ubicar(cuadro: HTMLElement, boton: HTMLElement) {
    const { right, top, bottom } = boton.getBoundingClientRect();
    const { offsetWidth: ancho, offsetHeight: alto } = cuadro;
    const { clientWidth, clientHeight } = document.documentElement;
    const abajo = bottom + BORDE;
    const entraAbajo = abajo + alto <= clientHeight - BORDE;
    const y = entraAbajo ? abajo : top - BORDE - alto;
    const entre = (valor: number, limite: number) =>
        Math.max(BORDE, Math.min(valor, limite - BORDE));

    cuadro.style.setProperty(
        '--x',
        `${entre(right - ancho, clientWidth - ancho)}px`,
    );
    cuadro.style.setProperty('--y', `${entre(y, clientHeight - alto)}px`);
    cuadro.dataset.hacia = entraAbajo ? 'abajo' : 'arriba';
}

export default function Almanaque({
    boton,
    elegido,
    hoy,
    cerrados,
    min,
    max,
    onElegir,
    onCerrar,
}: Props) {
    const cuadro = useRef<HTMLDialogElement>(null);
    const [cursor, setCursor] = useState(() =>
        acotar(elegido ?? hoy, min, max),
    );
    const dias = diasDelMes(cursor);
    const { mes, ano } = partesDelDia(cursor);
    const hueco = diaDeLaSemana(dias[0]) - 1;
    const filas = Math.max(5, Math.ceil((hueco + dias.length) / 7));

    const enfocar = () =>
        cuadro.current
            ?.querySelector<HTMLElement>('[data-cursor]')
            ?.focus({ preventScroll: true });

    useLayoutEffect(() => {
        const dialogo = cuadro.current;
        const ancla = boton.current;

        if (!dialogo || !ancla) {
            return;
        }

        const mover = () => ubicar(dialogo, ancla);

        dialogo.showModal();
        mover();
        enfocar();
        window.addEventListener('resize', mover);
        window.addEventListener('scroll', mover, { passive: true });

        return () => {
            window.removeEventListener('resize', mover);
            window.removeEventListener('scroll', mover);
            dialogo.close();
        };
    }, [boton]);

    // Un mes de 6 semanas es más alto
    useLayoutEffect(() => {
        if (cuadro.current && boton.current) {
            ubicar(cuadro.current, boton.current);
        }
    }, [filas, boton]);

    // Safari no enfoca al tocar
    useEffect(() => {
        const ancla = boton.current;

        return () => ancla?.focus({ preventScroll: true });
    }, [boton]);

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
        flushSync(() => setCursor(acotar(destino, min, max)));
        enfocar();
    };

    const flechas = [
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
    ];

    return (
        <dialog
            ref={cuadro}
            aria-label="Calendario"
            className="almanaque"
            onCancel={(e) => {
                e.preventDefault();
                onCerrar();
            }}
            onClose={({ currentTarget }) => !currentTarget.open && onCerrar()}
            onClick={({ target, currentTarget }) =>
                target === currentTarget && onCerrar()
            }
        >
            <div className="almanaque-hoja">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h2
                        aria-live="polite"
                        className="mr-auto pl-2 text-[1.375rem] leading-tight font-semibold tracking-[-0.02em]"
                    >
                        {mayuscula(mes)} {ano}
                    </h2>
                    {elegido !== hoy && hoy >= min && hoy <= max && (
                        <button
                            type="button"
                            className="pildora"
                            onClick={() => onElegir(hoy)}
                        >
                            Hoy
                        </button>
                    )}
                    {flechas.map(({ texto, meses, Icono, hay }) => (
                        <button
                            key={texto}
                            type="button"
                            aria-label={texto}
                            aria-disabled={!hay}
                            className={cn('redondo', !hay && 'opacity-35')}
                            onClick={() =>
                                hay &&
                                setCursor(
                                    acotar(sumarMeses(cursor, meses), min, max),
                                )
                            }
                        >
                            <Icono className="size-6" aria-hidden />
                        </button>
                    ))}
                </div>
                <table className="almanaque-mes" onKeyDown={moverCon}>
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
                        {Array.from({ length: filas }, (_, fila) => (
                            <tr key={fila}>
                                {semana.map(([, largo], columna) => {
                                    const fecha =
                                        dias[fila * 7 + columna - hueco];

                                    if (!fecha) {
                                        return <td key={largo} />;
                                    }

                                    const cerrado = estaCerrado(
                                        fecha,
                                        cerrados,
                                    );
                                    const nombre = [
                                        `${diaLargo(fecha)} de ${ano}`,
                                        fecha === hoy && 'hoy',
                                        cerrado && 'cerrado',
                                    ];

                                    return (
                                        <td key={largo}>
                                            <button
                                                type="button"
                                                disabled={
                                                    fecha < min || fecha > max
                                                }
                                                tabIndex={
                                                    fecha === cursor ? 0 : -1
                                                }
                                                data-cursor={
                                                    fecha === cursor
                                                        ? ''
                                                        : undefined
                                                }
                                                data-cerrado={
                                                    cerrado ? '' : undefined
                                                }
                                                aria-label={nombre
                                                    .filter(Boolean)
                                                    .join(', ')}
                                                aria-current={
                                                    fecha === hoy
                                                        ? 'date'
                                                        : undefined
                                                }
                                                aria-pressed={fecha === elegido}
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
            </div>
        </dialog>
    );
}
