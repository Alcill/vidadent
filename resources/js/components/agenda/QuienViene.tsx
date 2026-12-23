import type { Ahora, CitaConDia } from '@/lib/agenda';
import { hora, nombreDelDia } from '@/lib/agenda';
import { mayuscula } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { marcarCita } from '@/lib/marcar';
import { cn } from '@/lib/utils';

type Props = {
    proximas: CitaConDia[];
    ahora: Ahora;
    chica?: boolean;
    otroDia?: boolean;
    onAbrir: (cita: CitaConDia) => void;
};

const claro =
    'inline-flex min-h-12 items-center justify-center rounded-control px-5 font-semibold transition-[background-color,transform] duration-150 ease-salida active:scale-[0.98] motion-reduce:transform-none';

export default function QuienViene({
    proximas,
    ahora,
    chica = false,
    otroDia = false,
    onAbrir,
}: Props) {
    const [primera, ...siguen] = proximas;

    if (!primera) {
        return (
            <p className="font-titular text-3xl leading-tight tracking-[-0.02em]">
                No hay más citas reservadas
            </p>
        );
    }

    const esHoy = primera.dia === ahora.fecha;
    const empezo = esHoy && primera.inicio <= ahora.minuto;
    const falta = primera.inicio - ahora.minuto;
    const cuando = empezo
        ? 'Ahora'
        : esHoy
          ? 'Sigue'
          : mayuscula(nombreDelDia(primera.dia, ahora.fecha));

    return (
        <section aria-label="Quién viene">
            <button
                type="button"
                onClick={() => onAbrir(primera)}
                className="block w-full rounded-control text-left active:opacity-80"
            >
                <span className="flex items-baseline justify-between gap-4 text-xl">
                    <span className="font-semibold">{cuando}</span>
                    <span className="text-base text-niebla tabular-nums">
                        {empezo
                            ? `hasta ${hora(primera.fin)}`
                            : esHoy && falta < 240
                              ? `en ${duracion(falta)}`
                              : null}
                    </span>
                </span>
                <span
                    className={cn(
                        '-ml-[0.04em] block font-titular tracking-[-0.04em] tabular-nums',
                        chica
                            ? 'text-[5rem]'
                            : 'text-[clamp(5.5rem,24vw,8rem)] lg:text-[clamp(6.25rem,9.8vw,11rem)]',
                        otroDia && 'max-lg:text-[3.5rem]',
                        'leading-[0.95]',
                    )}
                >
                    {hora(primera.inicio)}
                </span>
                <span
                    className={cn(
                        'mt-1 line-clamp-3 font-titular tracking-[-0.02em] break-words lg:mt-3',
                        chica ? 'text-2xl' : 'text-[1.75rem] xl:text-[2.5rem]',
                        otroDia && 'max-lg:text-2xl',
                        'leading-[1.05]',
                    )}
                >
                    {primera.paciente}
                </span>
                <span
                    className={cn(
                        'mt-1.5 block text-lg break-words text-niebla lg:mt-3',
                        otroDia && 'max-lg:hidden',
                    )}
                >
                    {primera.servicio}
                </span>
            </button>
            {empezo && !chica && (
                <div
                    className={cn(
                        'mt-5 flex gap-3',
                        otroDia && 'max-lg:hidden',
                    )}
                >
                    <button
                        type="button"
                        onClick={() => marcarCita(primera.id, 'atendida')}
                        className={cn(
                            claro,
                            'grow bg-blanco text-tinta hover:bg-fondo',
                        )}
                    >
                        Atendida
                    </button>
                    <button
                        type="button"
                        onClick={() => marcarCita(primera.id, 'no_asistio')}
                        className={cn(
                            claro,
                            'grow border border-niebla hover:bg-tinta-media',
                        )}
                    >
                        No asistió
                    </button>
                </div>
            )}
            {siguen.length > 0 && (
                <ul
                    className={cn(
                        'mt-5 border-t border-tinta-media lg:mt-8',
                        otroDia && 'max-lg:hidden',
                    )}
                >
                    {siguen.map((cita, i) => (
                        <li
                            key={cita.id}
                            className={cn(
                                'border-b border-tinta-media',
                                i > 0 && 'hidden lg:block',
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => onAbrir(cita)}
                                className="flex min-h-14 w-full items-baseline gap-4 py-3 text-left hover:text-niebla active:opacity-80"
                            >
                                <span className="font-titular text-2xl tabular-nums">
                                    {hora(cita.inicio)}
                                </span>
                                <span className="min-w-0 break-words">
                                    {cita.dia !== primera.dia &&
                                        `${mayuscula(nombreDelDia(cita.dia, ahora.fecha))}, `}
                                    {cita.paciente}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
