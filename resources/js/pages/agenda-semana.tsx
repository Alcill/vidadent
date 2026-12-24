import { Head, Link } from '@inertiajs/react';
import IrAFecha from '@/components/agenda/IrAFecha';
import SemanaAEscala from '@/components/agenda/SemanaAEscala';
import SemanaEnTiras from '@/components/agenda/SemanaEnTiras';
import { BotonEnlace } from '@/components/Boton';
import Muela from '@/components/Muela';
import MarcoPanel from '@/layouts/MarcoPanel';
import { useActualizar } from '@/lib/actualizar';
import type { Ahora, CitaConDia, Dia } from '@/lib/agenda';
import { hora, nombreDelDia } from '@/lib/agenda';
import type { Cerrados } from '@/lib/calendario';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { escalaDe } from '@/lib/escala';
import { agenda, horarios } from '@/routes';
import { agendar, semana } from '@/routes/agenda';

type Props = {
    ahora: Ahora;
    cerrados: Cerrados;
    proximas: CitaConDia[];
    fecha: string;
    dias: Dia[];
};

const vivas = ['ahora', 'proximas', 'dias'];

function QuienSigue({
    proximas,
    ahora,
}: {
    proximas: CitaConDia[];
    ahora: Ahora;
}) {
    const [sigue, ...despues] = proximas;
    const url = ({ id, dia }: CitaConDia) =>
        agenda({ query: { dia, cita: id } });

    return (
        <div className="relative flex flex-1 flex-col max-lg:hidden">
            {sigue ? (
                <Link href={url(sigue)} className="relative z-10 block">
                    <span className="block text-suave">
                        {sigue.dia !== ahora.fecha
                            ? mayuscula(nombreDelDia(sigue.dia, ahora.fecha))
                            : sigue.inicio <= ahora.minuto
                              ? 'Ahora'
                              : 'Sigue'}
                    </span>
                    <span className="cifra mt-3 block text-[8.625rem]">
                        {hora(sigue.inicio)}
                    </span>
                    <span className="mt-6 line-clamp-2 pb-[0.12em] text-[2.125rem] leading-[1.08] font-medium tracking-[-0.03em] break-words">
                        {sigue.paciente}
                    </span>
                    <span className="block truncate text-suave">
                        {sigue.servicio}
                    </span>
                </Link>
            ) : (
                <p className="text-4xl font-medium tracking-[-0.03em]">
                    Sin citas
                </p>
            )}
            <Muela
                aria-hidden
                className="pointer-events-none absolute -bottom-4 -left-16 h-[min(28.4rem,50dvh)] w-auto max-w-none"
            />
            {despues.length > 0 && (
                <ul className="relative z-10 mt-auto -ml-3.5 divide-y divide-linea rounded-3xl bg-[rgb(18_42_50/0.86)] px-5 py-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]">
                    {despues.slice(0, 2).map((cita) => (
                        <li key={cita.id}>
                            <Link
                                href={url(cita)}
                                className="flex min-h-12.5 items-center gap-5"
                            >
                                <span className="text-xl font-medium tabular-nums">
                                    {hora(cita.inicio)}
                                </span>
                                <span className="min-w-0 truncate">
                                    {cita.dia !== sigue.dia &&
                                        `${mayuscula(nombreDelDia(cita.dia, ahora.fecha))}, `}
                                    {cita.paciente}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default function AgendaSemana({
    ahora,
    cerrados,
    proximas,
    fecha,
    dias,
}: Props) {
    const sinConexion = useActualizar(vivas);
    const domingo = dias[6];
    const visibles =
        domingo.tramos.length + domingo.citas.length === 0
            ? dias.slice(0, 6)
            : dias;
    const escala = escalaDe(visibles);
    const primero = partesDelDia(dias[0].fecha);
    const ultimo = partesDelDia(dias[6].fecha);
    const titulo = `${primero.numero}${primero.mes === ultimo.mes ? '' : ` de ${primero.mes}`} al ${ultimo.numero} de ${ultimo.mes}`;

    return (
        <MarcoPanel
            accionEnPanel
            className="marco-semana"
            lado={<QuienSigue proximas={proximas} ahora={ahora} />}
        >
            <Head title={`Semana, ${titulo}`} />
            <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-3 lg:mb-2">
                <h1 className="mr-auto text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] lg:mr-0">
                    {titulo}
                </h1>
                <IrAFecha
                    fecha={fecha}
                    hoy={ahora.fecha}
                    cerrados={cerrados}
                    salto={7}
                    url={(dia) => semana.url({ query: { dia } })}
                />
                <BotonEnlace
                    href={agendar()}
                    variante="blanco"
                    className="ml-auto min-h-12 rounded-full text-lg max-lg:hidden"
                >
                    Agendar cita
                </BotonEnlace>
            </div>
            {sinConexion && (
                <p role="status" className="mb-3 font-medium text-alerta">
                    Sin conexión desde las {hora(ahora.minuto)}.
                </p>
            )}
            {escala ? (
                <>
                    <div className="xl:hidden">
                        <SemanaEnTiras
                            dias={visibles}
                            rango={escala.rango}
                            ahora={ahora}
                        />
                    </div>
                    <div className="hidden flex-1 xl:grid">
                        <SemanaAEscala
                            dias={visibles}
                            escala={escala}
                            ahora={ahora}
                            sigue={proximas[0]?.id}
                        />
                    </div>
                </>
            ) : (
                <div className="grid flex-1 content-center justify-items-center gap-6 py-10">
                    <p className="text-4xl font-medium">Sin horario</p>
                    <BotonEnlace href={horarios()}>Horarios</BotonEnlace>
                </div>
            )}
        </MarcoPanel>
    );
}
