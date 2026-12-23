import { Head, Link } from '@inertiajs/react';
import DatosContacto from '@/components/DatosContacto';
import ListaServicios from '@/components/ListaServicios';
import Escena from '@/components/portada/Escena';
import type { Resumen } from '@/components/portada/Escena';
import Semana from '@/components/portada/Semana';
import type { Dia } from '@/components/portada/Semana';
import type { Contacto, Servicio } from '@/lib/citas';
import { reservar } from '@/routes';

type Props = {
    semana: Dia[];
    resumen: Resumen;
    servicios: Servicio[];
    contacto: Contacto;
};

const titulo =
    'font-titular text-[clamp(2.5rem,7vw,5rem)] leading-none tracking-[-0.03em]';
const enlacePie =
    'inline-flex min-h-11 items-center underline decoration-1 underline-offset-4 hover:decoration-2';

export default function Portada({
    semana,
    resumen,
    servicios,
    contacto,
}: Props) {
    return (
        <>
            <Head title="Consultorio dental" />
            <main>
                <Escena resumen={resumen} />
                {servicios.length > 0 && (
                    <section
                        aria-labelledby="servicios"
                        className="mx-auto max-w-6xl px-5 py-20 sm:px-10 sm:py-28"
                    >
                        <div className="mb-10 grid gap-4 sm:mb-14 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-end">
                            <h2 id="servicios" className={titulo}>
                                Servicios
                            </h2>
                            <p className="max-w-prose text-lg text-tinta-suave">
                                Toca el que necesitas y te mostramos los días
                                con lugar. El tiempo es lo que dura la cita.
                            </p>
                        </div>
                        <ListaServicios servicios={servicios} />
                    </section>
                )}
            </main>
            <footer className="sobre-tinta bg-tinta text-blanco">
                <div className="mx-auto max-w-6xl px-5 pt-20 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:pt-28">
                    {resumen.length > 0 && (
                        <section aria-labelledby="horario" className="mb-20">
                            <h2
                                id="horario"
                                className={`${titulo} mb-10 sm:mb-14`}
                            >
                                Horario
                            </h2>
                            <Semana semana={semana} />
                        </section>
                    )}
                    <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 border-t-2 border-blanco pt-6">
                        <div>
                            <DatosContacto contacto={contacto} />
                            <span className="font-marca text-2xl font-black uppercase">
                                Vidadent
                            </span>
                        </div>
                        <nav
                            aria-label="Pie de página"
                            className="flex flex-wrap gap-x-8 text-lg"
                        >
                            <Link href={reservar()} className={enlacePie}>
                                Agendar una cita
                            </Link>
                        </nav>
                    </div>
                </div>
            </footer>
        </>
    );
}
