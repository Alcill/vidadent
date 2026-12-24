import { Link } from '@inertiajs/react';
import type { Ahora, Dia, Parte, Tramo } from '@/lib/agenda';
import { cierreDe, partesDe } from '@/lib/agenda';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type Props = { dias: Dia[]; rango: Tramo; ahora: Ahora };

function resumen(dia: Dia): string {
    const total = dia.citas.length;
    const cierre = cierreDe(dia);

    if (total > 0) {
        return `${total} ${total === 1 ? 'cita' : 'citas'}`;
    }

    return cierre === 'sin-horario'
        ? 'Cerrado'
        : cierre === 'bloqueado'
          ? 'Bloqueado'
          : 'Libre';
}

const colores: Record<Parte['tipo'], string> = {
    cita: 'bg-[#8fc4d2]',
    libre: 'bg-velo',
    bloqueo: 'rayado',
    descanso: 'bg-transparent',
};

export default function SemanaEnTiras({ dias, rango, ahora }: Props) {
    const largo = rango.fin - rango.inicio;

    return (
        <ul className="filas">
            {dias.map((dia) => {
                const { numero, semana } = partesDelDia(dia.fecha);
                const esHoy = dia.fecha === ahora.fecha;
                const paso = dia.fecha < ahora.fecha;

                return (
                    <li key={dia.fecha}>
                        <Link
                            href={agenda({ query: { dia: dia.fecha } })}
                            aria-current={esHoy ? 'date' : undefined}
                            className="fila grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 py-3"
                        >
                            <span
                                className={cn(
                                    'text-[2.75rem] leading-none font-light tracking-[-0.06em] tabular-nums',
                                    paso && 'text-tenue',
                                )}
                            >
                                {numero}
                            </span>
                            <span className="min-w-0">
                                <span className="flex items-baseline justify-between gap-3">
                                    <span className="text-xl font-semibold">
                                        {esHoy ? 'Hoy' : mayuscula(semana)}
                                    </span>
                                    <span>{resumen(dia)}</span>
                                </span>
                                <span
                                    aria-hidden
                                    className="mt-1.5 flex h-4 gap-px"
                                >
                                    {partesDe(dia, rango).map((parte) => (
                                        <span
                                            key={parte.inicio}
                                            style={{
                                                width: `${((parte.fin - parte.inicio) * 100) / largo}%`,
                                            }}
                                            className={cn(
                                                'rounded-[3px]',
                                                colores[parte.tipo],
                                                parte.tipo === 'cita' &&
                                                    esHoy &&
                                                    'bg-blanco',
                                            )}
                                        />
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
