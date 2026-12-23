import { Link } from '@inertiajs/react';
import type { KeyboardEvent } from 'react';
import { diaLargo, mayuscula, partesDelDia, urlReserva } from '@/lib/citas';
import { cn } from '@/lib/utils';

type Estado = 'libre' | 'pocas' | 'lleno' | 'cerrado' | 'fuera';

export type Calendario = {
    mes: string;
    anterior: string | null;
    siguiente: string | null;
    dias: { fecha: string; estado: Estado }[];
};

type Props = {
    calendario: Calendario;
    servicio?: number | null;
    elegido?: string | null;
    onElegir: (dia: string) => void;
};

const estados: Record<
    Exclude<Estado, 'fuera'>,
    { texto: string; color: string }
> = {
    libre: { texto: 'Libre', color: 'bg-libre text-libre-tinta' },
    pocas: { texto: 'Pocas', color: 'bg-pocas text-pocas-tinta' },
    lleno: { texto: 'Lleno', color: 'bg-lleno text-lleno-tinta' },
    cerrado: { texto: 'Cerrado', color: 'bg-cerrado text-cerrado-tinta' },
};

const leyenda = [
    ['libre', 'Más de la mitad libre'],
    ['pocas', 'Quedan pocas horas'],
    ['lleno', 'Sin lugar'],
    ['cerrado', 'No se atiende'],
] as const;

const semana = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo',
];

const celda =
    'flex h-[clamp(3.75rem,9.5dvh,7rem)] w-full flex-col items-center justify-center rounded-control sm:h-[clamp(5.25rem,9.5dvh,7rem)] sm:items-start sm:justify-between sm:p-2.5 xl:p-3';

const saltos: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
};

function mover(evento: KeyboardEvent<HTMLTableElement>) {
    const salto = saltos[evento.key];
    const desde = (evento.target as HTMLElement).dataset.dia;

    if (!salto || !desde) {
        return;
    }

    evento.preventDefault();

    for (let dia = Number(desde) + salto; dia >= 1 && dia <= 31; dia += salto) {
        const destino = evento.currentTarget.querySelector<HTMLElement>(
            `[data-dia="${dia}"]`,
        );

        if (destino) {
            destino.focus();

            return;
        }
    }
}

function enSemanas(dias: Calendario['dias']) {
    const primero = new Date(`${dias[0].fecha}T00:00:00Z`).getUTCDay();
    const casillas = [
        ...Array.from({ length: (primero + 6) % 7 }, () => null),
        ...dias,
    ];
    const semanas = [];

    for (let i = 0; i < casillas.length; i += 7) {
        const fila = casillas.slice(i, i + 7);

        if (fila.some((dia) => dia && dia.estado !== 'fuera')) {
            semanas.push([
                ...fila,
                ...Array.from({ length: 7 - fila.length }, () => null),
            ]);
        }
    }

    return semanas;
}

function Contenido({
    numero,
    estado,
}: {
    numero: string;
    estado: Exclude<Estado, 'fuera'>;
}) {
    return (
        <>
            <span className="font-titular text-[1.625rem] leading-none tracking-[-0.02em] tabular-nums sm:text-[clamp(2rem,3.2vw,3.25rem)] sm:leading-[0.85]">
                {numero}
            </span>
            <span className="mt-1 text-[0.6875rem] leading-none font-medium sm:mt-0 sm:text-sm">
                {estados[estado].texto}
            </span>
        </>
    );
}

export default function PasoDia({
    calendario,
    servicio,
    elegido,
    onElegir,
}: Props) {
    const { mes, ano } = partesDelDia(`${calendario.mes}-01`);

    return (
        <>
            <div className="mb-3 flex items-center justify-between gap-4 sm:mb-5">
                <p
                    aria-live="polite"
                    className="text-xl font-semibold sm:text-2xl"
                >
                    {mayuscula(mes)} {ano}
                </p>
                <div className="flex gap-2">
                    {(
                        [
                            ['Anterior', calendario.anterior],
                            ['Siguiente', calendario.siguiente],
                        ] as const
                    ).map(([texto, destino]) =>
                        destino ? (
                            <Link
                                key={texto}
                                href={urlReserva({ servicio, mes: destino })}
                                preserveState
                                preserveScroll
                                className="inline-flex min-h-11 items-center rounded-control border border-borde bg-blanco px-3 font-semibold transition-colors duration-150 hover:bg-fondo active:bg-linea sm:px-4"
                            >
                                {texto}
                            </Link>
                        ) : (
                            <span
                                key={texto}
                                aria-hidden
                                className="inline-flex min-h-11 items-center rounded-control px-3 font-semibold text-borde sm:px-4"
                            >
                                {texto}
                            </span>
                        ),
                    )}
                </div>
            </div>
            <table
                onKeyDown={mover}
                className="-mx-1 w-[calc(100%+0.5rem)] table-fixed border-separate border-spacing-1 sm:-mx-1.5 sm:w-[calc(100%+0.75rem)] sm:border-spacing-1.5"
            >
                <caption className="sr-only">
                    Días de {mes} de {ano}
                </caption>
                <thead>
                    <tr>
                        {semana.map((dia) => (
                            <th
                                key={dia}
                                scope="col"
                                className="pb-1 text-center text-sm font-medium text-tinta-suave sm:text-left"
                            >
                                <abbr title={dia} className="no-underline">
                                    {dia.slice(0, 3)}
                                </abbr>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {enSemanas(calendario.dias).map((fila, i) => (
                        <tr key={i}>
                            {fila.map((dia, j) => {
                                if (!dia) {
                                    return <td key={j} />;
                                }

                                const { fecha, estado } = dia;
                                const { numero } = partesDelDia(fecha);

                                if (estado === 'fuera') {
                                    return (
                                        <td key={j} className="p-0">
                                            <span
                                                aria-hidden
                                                className={cn(
                                                    celda,
                                                    'font-titular text-[1.625rem] leading-none text-borde sm:text-[clamp(2rem,3.2vw,3.25rem)] sm:leading-[0.85]',
                                                )}
                                            >
                                                {numero}
                                            </span>
                                        </td>
                                    );
                                }

                                const { texto, color } = estados[estado];

                                return (
                                    <td key={j} className="p-0">
                                        {estado === 'libre' ||
                                        estado === 'pocas' ? (
                                            <Link
                                                href={urlReserva({
                                                    servicio,
                                                    dia: fecha,
                                                })}
                                                preserveState
                                                onClick={() => onElegir(fecha)}
                                                data-dia={numero}
                                                aria-label={`${diaLargo(fecha)}, ${texto.toLowerCase()}`}
                                                className={cn(
                                                    celda,
                                                    color,
                                                    'transition-[box-shadow,background-color,color] duration-150 hover:shadow-[inset_0_0_0_3px_currentColor] active:bg-tinta active:text-blanco',
                                                    elegido === fecha &&
                                                        'bg-tinta text-blanco',
                                                )}
                                            >
                                                <Contenido
                                                    numero={numero}
                                                    estado={estado}
                                                />
                                            </Link>
                                        ) : (
                                            <span className={cn(celda, color)}>
                                                <Contenido
                                                    numero={numero}
                                                    estado={estado}
                                                />
                                            </span>
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
            <ul
                aria-label="Qué significa cada color"
                className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:flex sm:flex-wrap sm:text-base"
            >
                {leyenda.map(([estado, texto]) => (
                    <li key={estado} className="flex items-center gap-2">
                        <span
                            aria-hidden
                            className={cn(
                                'size-4 shrink-0 rounded-[3px]',
                                estados[estado].color,
                            )}
                        />
                        {texto}
                    </li>
                ))}
            </ul>
        </>
    );
}
