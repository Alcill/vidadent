import { Head, usePage } from '@inertiajs/react';
import { BotonEnlace } from '@/components/Boton';
import Cancelar from '@/components/cita/Cancelar';
import CitaGrande from '@/components/cita/CitaGrande';
import { mayuscula, partesDelDia } from '@/lib/citas';
import type { Cita } from '@/lib/citas';
import { cn } from '@/lib/utils';
import { reservar } from '@/routes';
import { cancelar } from '@/routes/mis-citas';

type Props = {
    proximas: Cita[];
    anteriores: Cita[];
    telefono: string | null;
    tope: number;
};

const estados: Record<Cita['estado'], string> = {
    reservada: 'Ya pasó',
    atendida: 'Atendida',
    cancelada: 'Cancelada',
    no_asistio: 'No asististe',
};

const subtitulo = 'text-2xl font-semibold tracking-tight';

export default function MisCitas({
    proximas,
    anteriores,
    telefono,
    tope,
}: Props) {
    const { usuario } = usePage().props;

    return (
        <>
            <Head title="Mis citas" />
            <div className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
                <div>
                    <h1 className="font-titular text-[clamp(2.5rem,7vw,4.5rem)] leading-none tracking-[-0.03em]">
                        Mis citas
                    </h1>
                    <p className="mt-3 text-lg text-tinta-suave">
                        Hola, {usuario?.nombre}.
                    </p>
                </div>
                {proximas.length < tope ? (
                    <BotonEnlace
                        href={reservar()}
                        className="min-h-14 w-full px-7 text-lg sm:w-auto"
                    >
                        Agendar una cita
                    </BotonEnlace>
                ) : (
                    <p className="max-w-xs text-tinta-suave">
                        Tienes {tope} citas pendientes, el máximo. Cancela una
                        para reservar otra.
                    </p>
                )}
            </div>
            <section aria-labelledby="proximas">
                <h2 id="proximas" className={cn(subtitulo, 'mb-4')}>
                    Próximas
                </h2>
                {proximas.length === 0 ? (
                    <p className="border-t-2 border-tinta py-6 text-lg">
                        No tienes citas reservadas.
                    </p>
                ) : (
                    <ul className="sobre-tinta rounded-control bg-tinta px-5 text-blanco sm:px-10">
                        {proximas.map((cita) => (
                            <li
                                key={cita.id}
                                className="grid gap-8 border-tinta-media py-9 not-first:border-t sm:py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:items-end"
                            >
                                <CitaGrande cita={cita} />
                                <Cancelar
                                    cita={cita}
                                    url={cancelar.url(cita.id)}
                                    telefono={telefono}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            {anteriores.length > 0 && (
                <section aria-labelledby="anteriores" className="mt-16">
                    <h2 id="anteriores" className={cn(subtitulo, 'mb-4')}>
                        Anteriores
                    </h2>
                    <ul className="border-t-2 border-tinta">
                        {anteriores.map((cita) => {
                            const { semana, numero, mes, ano } = partesDelDia(
                                cita.dia,
                            );

                            return (
                                <li
                                    key={cita.id}
                                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-linea py-4 text-lg sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_8rem]"
                                >
                                    <span className="font-semibold break-words">
                                        {cita.servicio}
                                    </span>
                                    <span className="col-start-1 row-start-2 text-tinta-suave tabular-nums sm:col-start-2 sm:row-start-1">
                                        {mayuscula(semana)} {numero} de {mes} de{' '}
                                        {ano}, {cita.hora}
                                    </span>
                                    <span className="text-right">
                                        {estados[cita.estado]}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </>
    );
}
