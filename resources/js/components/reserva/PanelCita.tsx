import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Muela from '@/components/Muela';
import { mayuscula, partesDelDia, urlReserva } from '@/lib/citas';
import type { Eleccion, Servicio } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { cn } from '@/lib/utils';

type Props = {
    servicio?: Servicio;
    eleccion: Eleccion;
    persona?: string | null;
};

function Parte({
    destino,
    nombre,
    valor,
    children,
}: {
    destino: string;
    nombre: string;
    valor?: string | null;
    children: ReactNode;
}) {
    if (!valor) {
        return (
            <div className="border-t border-tinta-media py-5 font-titular text-3xl text-niebla">
                {nombre}
            </div>
        );
    }

    return (
        <Link
            href={destino}
            preserveState
            aria-label={`Cambiar ${nombre.toLowerCase()}, ${valor}`}
            className="group block border-t border-tinta-media py-5"
        >
            <div key={valor} className="dato-entra">
                {children}
            </div>
            <span
                aria-hidden
                className="mt-2 inline-block text-niebla underline decoration-1 underline-offset-4 group-hover:text-blanco"
            >
                Cambiar
            </span>
        </Link>
    );
}

export default function PanelCita({ servicio, eleccion, persona }: Props) {
    const dia = eleccion.dia ? partesDelDia(eleccion.dia) : null;
    return (
        <aside
            aria-label="Tu cita"
            className="sobre-tinta sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-tinta px-10 py-10 text-blanco lg:flex xl:px-14"
        >
            <div className="relative -mt-10 min-h-36 grow overflow-clip pt-10">
                <h2 className="text-lg font-semibold">Tu cita</h2>
                <Muela className="pointer-events-none absolute top-8 right-0 h-[min(54dvh,28vw,calc(100%-2.75rem))] w-auto max-w-none" />
            </div>
            <Parte
                nombre="Servicio"
                valor={servicio?.nombre}
                destino={urlReserva({})}
            >
                <p className="font-titular text-[clamp(2rem,3.4vw,3rem)] leading-none tracking-[-0.02em] break-words hyphens-auto">
                    {servicio?.nombre}
                </p>
                <p className="mt-2 text-lg">
                    {servicio && duracion(servicio.duracion)}
                </p>
            </Parte>
            <Parte
                nombre="Día"
                valor={dia && `${dia.semana} ${dia.numero} de ${dia.mes}`}
                destino={urlReserva({ servicio: servicio?.id })}
            >
                <p className="flex items-end gap-5">
                    <span className="font-titular text-[clamp(6rem,11vw,10rem)] leading-[0.78] tracking-[-0.04em] tabular-nums">
                        {dia?.numero}
                    </span>
                    <span className="pb-0.5 text-2xl leading-tight font-medium">
                        {dia && mayuscula(dia.semana)}
                        <br />
                        {dia?.mes}
                    </span>
                </p>
            </Parte>
            <Parte
                nombre="Hora"
                valor={eleccion.hora}
                destino={urlReserva({
                    servicio: servicio?.id,
                    dia: eleccion.dia,
                })}
            >
                <p className="font-titular text-7xl leading-none tracking-[-0.03em] tabular-nums">
                    {eleccion.hora}
                </p>
            </Parte>
            {persona && (
                <p className="border-t border-tinta-media pt-5 text-lg break-words">
                    A nombre de {persona}
                </p>
            )}
        </aside>
    );
}

export function BarraCita({
    servicio,
    eleccion,
    fija,
}: Props & { fija: boolean }) {
    const dia = eleccion.dia ? partesDelDia(eleccion.dia) : null;
    const elegidos = [
        servicio && {
            texto: servicio.nombre,
            url: urlReserva({}),
            clases: 'min-w-0 truncate',
        },
        dia && {
            texto: `${dia.semanaCorta} ${dia.numero} ${dia.mesCorto}`,
            url: urlReserva({ servicio: servicio?.id }),
            clases: 'shrink-0',
        },
        eleccion.hora && {
            texto: eleccion.hora,
            url: urlReserva({ servicio: servicio?.id, dia: eleccion.dia }),
            clases: 'shrink-0',
        },
    ].filter((parte) => !!parte);

    if (elegidos.length === 0) {
        return null;
    }

    return (
        <nav
            aria-label="Tu cita"
            className={cn(
                'sobre-tinta z-10 mt-auto flex items-center gap-1 bg-tinta px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-blanco lg:hidden',
                fija && 'sticky bottom-0',
            )}
        >
            {elegidos.map(({ texto, url, clases }) => (
                <Link
                    key={url}
                    href={url}
                    preserveState
                    aria-label={`Cambiar ${texto}`}
                    className={cn(
                        'dato-entra rounded-control px-2 py-3 text-lg font-semibold tabular-nums active:bg-tinta-media',
                        clases,
                    )}
                >
                    {texto}
                </Link>
            ))}
        </nav>
    );
}
