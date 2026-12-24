import { BotonEnlace } from '@/components/Boton';
import Cancelar from '@/components/cita/Cancelar';
import CitaGrande from '@/components/cita/CitaGrande';
import Titulo from '@/components/Titulo';
import MarcoPanel from '@/layouts/MarcoPanel';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import type { Cita } from '@/lib/citas';
import { reservar } from '@/routes';
import { cancelar } from '@/routes/mis-citas';

type Props = { proximas: Cita[]; anteriores: Cita[]; telefono: string | null };

const estados: Record<Cita['estado'], string> = {
    reservada: 'Ya pasó',
    atendida: 'Atendida',
    cancelada: 'Cancelada',
    no_asistio: 'No fuiste',
};

export default function MisCitas({ proximas, anteriores, telefono }: Props) {
    const [sigue, ...otras] = proximas;

    return (
        <MarcoPanel
            lado={
                <>
                    <Titulo>Mis citas</Titulo>
                    {otras.map((cita) => (
                        <section
                            key={cita.id}
                            aria-label={mayuscula(diaLargo(cita.dia))}
                            className="mt-4 grid gap-4 max-lg:hidden lg:mt-auto"
                        >
                            <OtraCita cita={cita} telefono={telefono} />
                        </section>
                    ))}
                </>
            }
        >
            {sigue ? (
                <>
                    <CitaGrande cita={sigue} />
                    <Cancelar
                        key={sigue.id}
                        cita={sigue}
                        url={cancelar.url(sigue.id)}
                        telefono={telefono}
                    />
                </>
            ) : (
                <div className="grid flex-1 content-center gap-8 py-6">
                    <p className="text-4xl font-medium tracking-[-0.03em] lg:text-6xl">
                        No tienes citas.
                    </p>
                    <BotonEnlace href={reservar()} tamano="alto">
                        Agendar cita
                    </BotonEnlace>
                </div>
            )}
            {otras.map((cita) => (
                <section
                    key={cita.id}
                    aria-label={mayuscula(diaLargo(cita.dia))}
                    className="mt-8 grid gap-4 border-t border-linea pt-6 lg:hidden"
                >
                    <OtraCita cita={cita} telefono={telefono} />
                </section>
            ))}
            {anteriores.length > 0 && (
                <details className="mt-3">
                    <summary className="enlace">Anteriores</summary>
                    <ul className="mt-2 grid gap-1.5">
                        {anteriores.map((cita) => (
                            <li
                                key={cita.id}
                                className="fila grid-cols-[minmax(0,1fr)_auto] gap-x-4"
                            >
                                <span className="text-lg font-semibold break-words lg:text-xl">
                                    {cita.servicio}
                                </span>
                                <span className="row-span-2 text-right">
                                    {estados[cita.estado]}
                                </span>
                                <span className="text-suave tabular-nums">
                                    {mayuscula(diaLargo(cita.dia))} de{' '}
                                    {partesDelDia(cita.dia).ano}, {cita.hora}
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </MarcoPanel>
    );
}

function OtraCita({ cita, telefono }: { cita: Cita; telefono: string | null }) {
    return (
        <>
            <p>
                <span className="block text-2xl font-medium lg:text-3xl">
                    {mayuscula(diaLargo(cita.dia))}
                </span>
                <span className="cifra my-3 block text-7xl lg:text-8xl">
                    {cita.hora}
                </span>
                <span className="block text-xl break-words text-suave lg:text-2xl">
                    {cita.servicio}
                </span>
            </p>
            <Cancelar
                cita={cita}
                url={cancelar.url(cita.id)}
                telefono={telefono}
            />
        </>
    );
}
