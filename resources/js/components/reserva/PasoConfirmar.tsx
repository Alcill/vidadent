import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import { diaLargo } from '@/lib/citas';
import type { Eleccion, Servicio } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { confirmar } from '@/routes/reservar';

export type Persona = { nombre: string; telefono: string };

type Props = { servicio: Servicio; eleccion: Eleccion; persona: Persona };

export default function PasoConfirmar({ servicio, eleccion, persona }: Props) {
    return (
        <Form action={confirmar.url({ query: eleccion })} method="post">
            {({ processing }) => (
                <>
                    <p className="max-w-3xl font-titular text-[clamp(1.75rem,4vw,3.25rem)] leading-[1.12] tracking-[-0.02em] text-balance">
                        {servicio.nombre}, el {diaLargo(eleccion.dia ?? '')} a
                        las {eleccion.hora}
                    </p>
                    <p className="mt-6 text-lg text-tinta-suave">
                        Dura {duracion(servicio.duracion)}. A nombre de{' '}
                        {persona.nombre}, teléfono{' '}
                        <span className="whitespace-nowrap">
                            {persona.telefono}
                        </span>
                        .
                    </p>
                    <Boton
                        procesando={processing}
                        className="mt-10 min-h-16 w-full px-10 text-xl sm:w-auto"
                    >
                        Reservar cita
                    </Boton>
                </>
            )}
        </Form>
    );
}
