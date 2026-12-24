import { Link } from '@inertiajs/react';
import type { Servicio } from '@/lib/citas';
import type { Consulta, Ir } from '@/lib/recorrido';
import { cn } from '@/lib/utils';

type Props = {
    servicios: Servicio[];
    elegido: number | null;
    ir: Ir;
    conserva?: Consulta;
};

const EN_FILA = 6;

export default function Servicios({ servicios, elegido, ir, conserva }: Props) {
    return (
        <nav aria-label="Servicio">
            <ul
                className={cn(
                    'flex flex-wrap gap-2',
                    servicios.length > EN_FILA &&
                        'max-lg:-mx-3 max-lg:grid max-lg:auto-cols-max max-lg:grid-flow-col max-lg:grid-rows-2 max-lg:overflow-x-auto max-lg:px-3 max-lg:pb-1',
                )}
            >
                {servicios.map(({ id, nombre }) => (
                    <li key={id} className="grid max-w-full">
                        <Link
                            href={ir({ ...conserva, servicio: id })}
                            preserveState
                            preserveScroll
                            replace
                            aria-current={id === elegido ? 'true' : undefined}
                            className="pildora max-lg:max-w-[75vw] lg:min-h-[clamp(3rem,6.2dvh,3.5rem)] lg:px-5 lg:text-xl"
                        >
                            {nombre}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
