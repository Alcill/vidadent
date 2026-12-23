import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import FormularioBloqueo from '@/components/FormularioBloqueo';
import type { Tramo } from '@/components/SemanaHorario';
import SemanaHorario from '@/components/SemanaHorario';
import TituloEnColumna from '@/components/TituloEnColumna';
import MarcoOdontologo from '@/layouts/MarcoOdontologo';
import { quitar } from '@/routes/bloqueos';

type Props = {
    tramos: Tramo[];
    bloqueos: { id: number; cuando: string; motivo: string | null }[];
    hoy: string;
};

export default function Horarios({ tramos, bloqueos, hoy }: Props) {
    return (
        <MarcoOdontologo
            columna={
                <TituloEnColumna titulo="Horarios">
                    Las horas en que atiendes cada semana. Una cita tiene que
                    caber entera en un tramo.
                </TituloEnColumna>
            }
        >
            <div className="max-w-4xl lg:pt-10">
                <SemanaHorario tramos={tramos} />
            </div>

            <section className="mt-16 max-w-4xl">
                <h2 className="font-titular text-4xl leading-none tracking-[-0.03em]">
                    Bloqueos
                </h2>
                <p className="mt-2 max-w-prose text-tinta-suave">
                    Horas o días en que no atiendes, como feriados y vacaciones.
                </p>
                <div className="mt-6 grid gap-10 md:grid-cols-2 md:gap-14">
                    <div>
                        <h3 className="mb-3 text-lg font-semibold">
                            Bloqueos próximos
                        </h3>
                        {bloqueos.length === 0 ? (
                            <p className="text-tinta-suave">
                                No tienes bloqueos próximos.
                            </p>
                        ) : (
                            <ul className="border-t border-linea">
                                {bloqueos.map((bloqueo) => (
                                    <li
                                        key={bloqueo.id}
                                        className="flex items-center justify-between gap-4 border-b border-linea py-3"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium tabular-nums first-letter:uppercase">
                                                {bloqueo.cuando}
                                            </p>
                                            {bloqueo.motivo && (
                                                <p className="break-words text-tinta-suave">
                                                    {bloqueo.motivo}
                                                </p>
                                            )}
                                        </div>
                                        <Form
                                            {...quitar.form(bloqueo.id)}
                                            options={{
                                                preserveScroll: 'errors',
                                            }}
                                        >
                                            {({ processing }) => (
                                                <Boton
                                                    variante="secundario"
                                                    procesando={processing}
                                                    aria-label={`Quitar bloqueo, ${bloqueo.cuando}`}
                                                >
                                                    Quitar
                                                </Boton>
                                            )}
                                        </Form>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div>
                        <h3 className="mb-3 text-lg font-semibold">
                            Nuevo bloqueo
                        </h3>
                        <FormularioBloqueo hoy={hoy} />
                    </div>
                </div>
            </section>
        </MarcoOdontologo>
    );
}
