import { Link } from '@inertiajs/react';
import type { Ahora, Dia, Parte, Tramo } from '@/lib/agenda';
import { cierreDe, hora, minutosLibres, partesDe } from '@/lib/agenda';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type Props = { dias: Dia[]; rango: Tramo; ahora: Ahora };

function resumen(dia: Dia, rango: Tramo): string {
    const { citas } = dia;
    const cierre = cierreDe(dia);

    if (citas.length === 0) {
        return cierre === 'sin-horario'
            ? 'Cerrado'
            : cierre === 'bloqueado'
              ? 'Bloqueado'
              : 'Sin citas';
    }

    const libres = minutosLibres(dia, rango);

    return `${citas.length} ${citas.length === 1 ? 'cita' : 'citas'}, desde ${hora(citas[0].inicio)}${libres > 0 ? `, ${duracion(libres)} libres` : ', lleno'}`;
}

const colores: Record<Parte['tipo'], string> = {
    cita: 'bg-tinta',
    libre: 'bg-blanco',
    bloqueo: 'bg-niebla',
    descanso: 'bg-transparent',
};

export default function SemanaEnTiras({ dias, rango, ahora }: Props) {
    const largo = rango.fin - rango.inicio;

    return (
        <ul className="mt-3 border-t border-linea lg:hidden">
            {dias.map((dia) => {
                const { numero, semana } = partesDelDia(dia.fecha);
                const esHoy = dia.fecha === ahora.fecha;

                return (
                    <li key={dia.fecha} className="border-b border-linea">
                        <Link
                            href={agenda({ query: { dia: dia.fecha } })}
                            className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-3 py-3.5 active:bg-blanco"
                        >
                            <span
                                className={cn(
                                    'font-titular text-5xl leading-none tracking-[-0.04em] tabular-nums',
                                    dia.fecha < ahora.fecha &&
                                        'text-tinta-suave',
                                )}
                            >
                                {numero}
                            </span>
                            <span className="min-w-0">
                                <span className="block text-lg leading-tight font-semibold">
                                    {mayuscula(semana)}
                                    {esHoy && ', hoy'}
                                </span>
                                <span className="block text-tinta-suave tabular-nums">
                                    {resumen(dia, rango)}
                                </span>
                                <span
                                    aria-hidden
                                    className="relative mt-2 flex h-5"
                                >
                                    {partesDe(dia, rango).map((parte) => (
                                        <span
                                            key={parte.inicio}
                                            style={{
                                                width: `${((parte.fin - parte.inicio) * 100) / largo}%`,
                                            }}
                                            className={cn(
                                                'h-full',
                                                parte.tipo === 'cita' &&
                                                    'pr-px',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'block h-full',
                                                    colores[parte.tipo],
                                                )}
                                            />
                                        </span>
                                    ))}
                                </span>
                            </span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
