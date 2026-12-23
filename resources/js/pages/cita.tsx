import { Head, Link } from '@inertiajs/react';
import Avisos from '@/components/Avisos';
import { BotonEnlace } from '@/components/Boton';
import Cancelar from '@/components/cita/Cancelar';
import CitaGrande from '@/components/cita/CitaGrande';
import Muela from '@/components/Muela';
import type { Cita as DatosCita } from '@/lib/citas';
import { portada, reservar } from '@/routes';

type Props = { cita: DatosCita; telefono: string | null; cancelar: string };

export default function Cita({ cita, telefono, cancelar }: Props) {
    const reservada = cita.estado === 'reservada';

    return (
        <div className="sobre-tinta min-h-dvh bg-tinta text-blanco">
            <Head title="Tu cita" />
            <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:pt-6">
                <header>
                    <Link
                        href={portada()}
                        className="inline-flex min-h-11 items-center rounded-sm font-marca text-2xl font-black uppercase"
                    >
                        Vidadent
                    </Link>
                </header>
                <main className="grid grow pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-20">
                    <div className="grid content-between gap-12">
                        <div>
                            <Avisos />
                            <h1 className="font-titular text-[clamp(2.5rem,7vw,5rem)] leading-none tracking-[-0.03em]">
                                {cita.estado === 'cancelada'
                                    ? 'Cita cancelada'
                                    : 'Tu cita'}
                            </h1>
                        </div>
                        <CitaGrande cita={cita} />
                        <div>
                            {reservada && !cita.yaPaso ? (
                                <Cancelar
                                    cita={cita}
                                    url={cancelar}
                                    telefono={telefono}
                                />
                            ) : (
                                <BotonEnlace
                                    href={reservar()}
                                    className="min-h-14 px-7 text-lg"
                                >
                                    Agendar otra cita
                                </BotonEnlace>
                            )}
                        </div>
                    </div>
                    <Muela className="hidden h-[min(72dvh,42rem)] w-auto self-end lg:block" />
                </main>
            </div>
        </div>
    );
}
