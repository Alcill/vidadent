import { Head, Link, usePage } from '@inertiajs/react';
import { BotonWhatsapp } from '@/components/Boton';
import Escena from '@/components/portada/Escena';
import type { Servicio } from '@/lib/citas';
import { useMovimientoReducido } from '@/lib/movimiento';
import { cn } from '@/lib/utils';
import { reservar } from '@/routes';
import type { Imagen } from '@/types/global';

type Props = {
    capas: Imagen[];
    horario: { dias: string; horas: string[] }[];
    servicios: Servicio[];
    whatsapp: string | null;
};

const MUCHOS = 6;

export default function Portada({
    capas,
    horario,
    servicios,
    whatsapp,
}: Props) {
    const { logo } = usePage().props;
    const quieto = useMovimientoReducido();
    const piezas = logo ? (capas.length > 0 ? capas : [logo]) : [];

    return (
        <>
            <Head title="Consultorio dental" />
            <main>
                <Escena
                    key={String(quieto)}
                    piezas={quieto ? [] : piezas}
                    quieto={quieto}
                />
                {quieto && logo && (
                    <img
                        src={logo.url}
                        alt=""
                        width={logo.ancho}
                        height={logo.alto}
                        className="logo-quieto"
                    />
                )}
                <div className="relative mx-auto grid max-w-[94rem] grid-cols-[minmax(0,1fr)] gap-12 px-4 pt-12 pb-[max(4rem,env(safe-area-inset-bottom))] sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:px-11 lg:pt-18 lg:pb-24">
                    <ul aria-label="Servicios">
                        {servicios.map(({ id, nombre }) => (
                            <li key={id}>
                                <Link
                                    href={reservar({ query: { servicio: id } })}
                                    className={cn(
                                        'block py-[0.12em] font-medium tracking-[-0.05em] break-words decoration-[0.05em] underline-offset-[0.12em] hover:underline',
                                        servicios.length > MUCHOS
                                            ? 'text-[min(clamp(2.375rem,4.4vw,4rem),15vw)] leading-[1.02]'
                                            : 'text-[min(clamp(2.75rem,7.2vw,6.5rem),17vw)] leading-[1.02]',
                                    )}
                                >
                                    {nombre}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {(horario.length > 0 || whatsapp) && (
                        <section
                            aria-label="Horario"
                            className={cn(
                                'vidrio grid content-between gap-8 p-6 sm:p-9',
                                servicios.length > MUCHOS &&
                                    'self-start lg:sticky lg:top-8',
                            )}
                        >
                            <dl className="grid gap-6">
                                {horario.map(({ dias, horas }) => (
                                    <div
                                        key={dias}
                                        className="text-[clamp(1.75rem,3.6vw,3.375rem)] leading-[1.2] tracking-[-0.03em]"
                                    >
                                        <dt className="font-semibold">
                                            {dias}
                                        </dt>
                                        {horas.map((tramo) => (
                                            <dd
                                                key={tramo}
                                                className="text-suave tabular-nums"
                                            >
                                                {tramo}
                                            </dd>
                                        ))}
                                    </div>
                                ))}
                            </dl>
                            {whatsapp && (
                                <BotonWhatsapp
                                    href={whatsapp}
                                    variante="blanco"
                                    tamano="medio"
                                />
                            )}
                        </section>
                    )}
                </div>
            </main>
        </>
    );
}
