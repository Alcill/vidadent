import { TriangleAlert } from 'lucide-react';
import type { CitaConDia, Lista } from '@/lib/agenda';
import { hora, nombreDelDia } from '@/lib/agenda';
import { mayuscula } from '@/lib/citas';
import { cn } from '@/lib/utils';

type Props = {
    tipo: 'resolver' | 'marcar';
    lista: Lista;
    hoy: string;
    onAbrir: (cita: CitaConDia) => void;
};

export default function Pendientes({ tipo, lista, hoy, onAbrir }: Props) {
    if (lista.total === 0) {
        return null;
    }

    const resolver = tipo === 'resolver';
    const una = lista.total === 1;
    const resto = lista.total - lista.citas.length;

    return (
        <details
            className={cn(
                'group mt-3',
                resolver
                    ? 'rounded-control border-2 border-tinta bg-blanco'
                    : 'text-tinta-suave',
            )}
        >
            <summary
                className={cn(
                    'flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control [&::-webkit-details-marker]:hidden',
                    resolver ? 'px-4 text-lg font-semibold' : 'px-0',
                )}
            >
                {resolver && (
                    <TriangleAlert
                        className="size-5 shrink-0"
                        strokeWidth={2.5}
                        aria-hidden
                    />
                )}
                <span>
                    {resolver
                        ? `${lista.total} ${una ? 'cita' : 'citas'} por resolver`
                        : `${una ? 'Falta' : 'Faltan'} marcar ${lista.total} ${una ? 'cita que ya pasó' : 'citas que ya pasaron'}`}
                </span>
                <span className="ml-auto font-medium underline decoration-1 underline-offset-4">
                    <span className="group-open:hidden">Ver</span>
                    <span className="hidden group-open:inline">Ocultar</span>
                </span>
            </summary>
            <div className={cn('pb-3', resolver && 'px-4')}>
                {resolver && (
                    <p className="mb-2 max-w-prose">
                        Quedaron en un bloqueo o fuera del horario. Muévelas o
                        cancélalas, y avisa al paciente.
                    </p>
                )}
                <ul className="border-t border-linea text-tinta">
                    {lista.citas.map((cita) => (
                        <li key={cita.id} className="border-b border-linea">
                            <button
                                type="button"
                                onClick={() => onAbrir(cita)}
                                className="grid min-h-14 w-full grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 py-2.5 text-left hover:underline"
                            >
                                <span className="font-titular text-xl tabular-nums">
                                    {hora(cita.inicio)}
                                </span>
                                <span className="break-words">
                                    <span className="font-semibold">
                                        {cita.paciente}
                                    </span>
                                    <span className="block text-tinta-suave">
                                        {mayuscula(nombreDelDia(cita.dia, hoy))}
                                        , {cita.servicio}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
                {resto > 0 && <p className="mt-2">Y {resto} más.</p>}
            </div>
        </details>
    );
}
