import { Link } from '@inertiajs/react';
import { urlReserva } from '@/lib/citas';
import type { Eleccion } from '@/lib/citas';
import { cn } from '@/lib/utils';

type Props = {
    horas: string[];
    eleccion: Eleccion;
    onElegir: (hora: string) => void;
};

export default function PasoHora({ horas, eleccion, onElegir }: Props) {
    const grupos = [
        ['Mañana', horas.filter((hora) => hora < '12:00')],
        ['Tarde', horas.filter((hora) => hora >= '12:00')],
    ] as const;

    return (
        <div className="grid gap-9 sm:gap-12">
            {grupos.map(([nombre, delGrupo]) =>
                delGrupo.length === 0 ? null : (
                    <section key={nombre} aria-label={nombre}>
                        <h2 className="mb-3 text-xl font-semibold sm:mb-4 sm:text-2xl">
                            {nombre}
                        </h2>
                        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] sm:gap-3">
                            {delGrupo.map((hora) => (
                                <li key={hora}>
                                    <Link
                                        href={urlReserva({
                                            ...eleccion,
                                            hora,
                                        })}
                                        preserveState
                                        onClick={() => onElegir(hora)}
                                        className={cn(
                                            'flex min-h-16 items-center justify-center rounded-control bg-blanco font-titular text-2xl tracking-[-0.01em] tabular-nums transition-colors duration-150 hover:bg-tinta hover:text-blanco active:bg-tinta active:text-blanco sm:min-h-20 sm:text-3xl',
                                            eleccion.hora === hora &&
                                                'bg-tinta text-blanco',
                                        )}
                                    >
                                        {hora}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ),
            )}
        </div>
    );
}
