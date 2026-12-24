import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import type { DiaCalendario, EnElDia, Ir } from '@/lib/recorrido';

type Props = {
    calendario: EnElDia['calendario'];
    servicio: number | null;
    ir: Ir;
};

const palabras: Record<DiaCalendario['estado'], string> = {
    libre: 'libre',
    pocas: 'casi lleno',
    lleno: 'lleno',
    cerrado: 'cerrado',
    fuera: 'no disponible',
};

const leyenda = ['libre', 'pocas', 'lleno'] as const;

const saltos: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
};

function saltar(evento: KeyboardEvent<HTMLUListElement>) {
    const salto = saltos[evento.key];
    const dias = [...evento.currentTarget.children];
    let lugar = dias.findIndex((dia) => dia.contains(document.activeElement));

    if (!salto || lugar < 0) {
        return;
    }

    evento.preventDefault();

    while (dias[(lugar += salto)]) {
        const enlace = dias[lugar].querySelector('a');

        if (enlace) {
            enlace.focus();

            return;
        }
    }
}

export default function Calendario({ calendario, servicio, ir }: Props) {
    const { dias, anterior, siguiente } = calendario;
    const meses = [
        ...new Set(dias.map(({ fecha }) => partesDelDia(fecha).mes)),
    ];
    const flechas = [
        { pagina: anterior, texto: 'Semanas anteriores', Icono: ChevronLeft },
        { pagina: siguiente, texto: 'Semanas siguientes', Icono: ChevronRight },
    ];

    return (
        <>
            <div className="my-3 flex flex-wrap items-center gap-x-3 gap-y-2 lg:mt-4 lg:mb-2.5 lg:gap-x-4">
                <h2 className="text-[clamp(1.25rem,6.2vw,1.625rem)] leading-tight font-semibold tracking-[-0.02em] lg:text-[1.75rem]">
                    {mayuscula(new Intl.ListFormat('es').format(meses))}
                </h2>
                <div className="ml-auto flex gap-2 lg:ml-0">
                    {flechas.map(({ pagina, texto, Icono }) =>
                        pagina ? (
                            <Link
                                key={texto}
                                href={ir({ servicio, pagina })}
                                preserveScroll
                                preserveState
                                aria-label={texto}
                                className="redondo"
                            >
                                <Icono className="size-6" aria-hidden />
                            </Link>
                        ) : (
                            <span
                                key={texto}
                                aria-hidden
                                className="redondo opacity-35"
                            >
                                <Icono className="size-6" />
                            </span>
                        ),
                    )}
                </div>
                <ul className="flex w-full flex-wrap gap-x-4 text-suave lg:ml-auto lg:w-auto">
                    {leyenda.map((estado) => (
                        <li key={estado} className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className="muestra"
                                data-estado={estado}
                            />
                            {mayuscula(palabras[estado])}
                        </li>
                    ))}
                </ul>
            </div>
            <div
                aria-hidden
                className="dias-de-la-semana mb-2 grid grid-cols-7 gap-1.5 text-center text-suave"
            >
                {dias.slice(0, 7).map(({ fecha }) => (
                    <span key={fecha}>
                        {mayuscula(
                            partesDelDia(fecha).semanaCorta.replace('.', ''),
                        )}
                    </span>
                ))}
            </div>
            <ul aria-label="Días" className="semanas" onKeyDown={saltar}>
                {dias.map(({ fecha, estado }) => {
                    const { numero } = partesDelDia(fecha);
                    const abierto = estado === 'libre' || estado === 'pocas';
                    const texto = `${diaLargo(fecha)}, ${palabras[estado]}`;

                    return (
                        <li key={fecha} className="grid">
                            {abierto ? (
                                <Link
                                    href={ir({ servicio, dia: fecha })}
                                    preserveState
                                    aria-label={texto}
                                    className="dia"
                                    data-estado={estado}
                                >
                                    {numero}
                                </Link>
                            ) : (
                                <span className="dia" data-estado={estado}>
                                    <span aria-hidden>{numero}</span>
                                    <span className="sr-only">{texto}</span>
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </>
    );
}
