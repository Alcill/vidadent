import { Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import { BotonEnlace } from '@/components/Boton';
import Enlace from '@/components/Enlace';
import type { EnLaHora, Ir } from '@/lib/recorrido';

type Props = { recorrido: EnLaHora; ir: Ir };

export function PasoHora({ recorrido, ir }: Props) {
    const { eleccion, horas, pagina } = recorrido;
    const { servicio, dia, hora } = eleccion;

    return (
        <>
            <p className="cifra hora-gigante">{hora}</p>
            <div className="grid gap-3.5">
                <BotonEnlace
                    href={ir({ servicio, dia, hora })}
                    preserveState
                    tamano="alto"
                >
                    Continuar
                </BotonEnlace>
                <div className="flex gap-3.5 *:flex-1">
                    {horas.length > 1 && (
                        <BotonEnlace
                            href={ir({ servicio, dia, paso: 'horas' })}
                            preserveState
                            variante="velo"
                            tamano="medio"
                        >
                            Otra hora
                        </BotonEnlace>
                    )}
                    <BotonEnlace
                        href={ir({
                            servicio,
                            pagina: pagina > 1 ? pagina : null,
                        })}
                        preserveState
                        variante="velo"
                        tamano="medio"
                    >
                        Otro día
                    </BotonEnlace>
                </div>
            </div>
        </>
    );
}

export function PasoHoras({ recorrido, ir }: Props) {
    const { eleccion, horas } = recorrido;
    const { servicio, dia } = eleccion;
    const partes = [
        { nombre: 'Mañana', horas: horas.filter((hora) => hora < '13:00') },
        { nombre: 'Tarde', horas: horas.filter((hora) => hora >= '13:00') },
    ].filter((parte) => parte.horas.length > 0);
    const filas = partes.reduce(
        (suma, parte) => suma + Math.ceil(parte.horas.length / 4),
        0,
    );

    return (
        <div
            className="flex flex-1 flex-col gap-7"
            style={{ '--filas': filas } as CSSProperties}
        >
            {partes.map((parte) => (
                <section key={parte.nombre}>
                    <h2 className="mb-3.5 text-2xl leading-tight font-medium lg:text-[2rem]">
                        {parte.nombre}
                    </h2>
                    <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:gap-3.5">
                        {parte.horas.map((hora) => (
                            <li key={hora} className="grid">
                                <Link
                                    href={ir({ servicio, dia, hora })}
                                    preserveState
                                    className="boton boton-velo min-h-18 px-1 text-[1.6875rem] tracking-[-0.03em] tabular-nums lg:min-h-[clamp(3.25rem,(100dvh-29rem)/var(--filas),6.5rem)] lg:text-[clamp(1.75rem,4.2dvh,2.375rem)]"
                                >
                                    {hora}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
            <Enlace
                href={ir({ servicio, dia })}
                preserveState
                className="mt-auto self-center"
            >
                Volver
            </Enlace>
        </div>
    );
}
