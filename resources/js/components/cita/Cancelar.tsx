import { Form } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Boton from '@/components/Boton';
import type { Cita } from '@/lib/citas';

type Props = { cita: Cita; url: string; telefono: string | null };

export default function Cancelar({ cita, url, telefono }: Props) {
    const [preguntando, setPreguntando] = useState(false);
    const pregunta = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        if (preguntando) {
            pregunta.current?.focus();
        }
    }, [preguntando]);

    if (!cita.sePuedeCancelar) {
        return (
            <p className="text-lg lg:text-xl">
                Faltan menos de 24 horas. Para cancelar, llama al{' '}
                {telefono ? (
                    <a
                        href={`tel:${telefono.replace(/[^+\d]/g, '')}`}
                        className="font-semibold whitespace-nowrap underline underline-offset-4"
                    >
                        {telefono}
                    </a>
                ) : (
                    'consultorio'
                )}
                .
            </p>
        );
    }

    if (!preguntando) {
        return (
            <Boton
                type="button"
                variante="velo"
                tamano="medio"
                className="w-full"
                aria-label={`Cancelar la cita de ${cita.servicio}`}
                onClick={() => setPreguntando(true)}
            >
                Cancelar
            </Boton>
        );
    }

    return (
        <Form action={url} method="post" options={{ preserveScroll: true }}>
            {({ processing }) => (
                <>
                    <p
                        ref={pregunta}
                        tabIndex={-1}
                        className="mb-3.5 text-2xl font-medium outline-none"
                    >
                        ¿Cancelar esta cita?
                    </p>
                    <div className="flex gap-3.5 *:flex-1">
                        <Boton
                            procesando={processing}
                            variante="blanco"
                            tamano="medio"
                        >
                            Sí, cancelar
                        </Boton>
                        <Boton
                            type="button"
                            variante="velo"
                            tamano="medio"
                            onClick={() => setPreguntando(false)}
                        >
                            No
                        </Boton>
                    </div>
                </>
            )}
        </Form>
    );
}
