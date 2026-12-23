import { Link } from '@inertiajs/react';
import { precio, urlReserva } from '@/lib/citas';
import type { Servicio } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { cn } from '@/lib/utils';

type Props = {
    servicios: Servicio[];
    elegido?: number | null;
    onElegir?: (id: number) => void;
};

export default function ListaServicios({
    servicios,
    elegido,
    onElegir,
}: Props) {
    return (
        <ul className="border-t-2 border-tinta">
            {servicios.map((servicio) => (
                <li key={servicio.id} className="border-b border-linea">
                    <Link
                        href={urlReserva({ servicio: servicio.id })}
                        preserveState={onElegir !== undefined}
                        onClick={() => onElegir?.(servicio.id)}
                        aria-current={
                            elegido === servicio.id ? 'true' : undefined
                        }
                        className={cn(
                            'group -mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 rounded-control px-3 py-4 transition-colors duration-150 hover:bg-tinta hover:text-blanco active:bg-tinta active:text-blanco sm:-mx-5 sm:px-5 sm:py-5',
                            elegido === servicio.id && 'bg-tinta text-blanco',
                        )}
                    >
                        <span className="font-titular text-[clamp(1.75rem,5vw,3.25rem)] leading-[1.05] tracking-[-0.02em] break-words">
                            {servicio.nombre}
                        </span>
                        <span className="text-right text-lg tabular-nums sm:text-xl">
                            {duracion(servicio.duracion)}
                            {servicio.precio && (
                                <span className="block sm:ml-6 sm:inline">
                                    {precio(servicio.precio)}
                                </span>
                            )}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
