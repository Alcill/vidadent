import { Form } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Boton from '@/components/Boton';
import type { Cita } from '@/lib/citas';

type Props = { cita: Cita; url: string; telefono: string | null };

const secundario =
    'inline-flex min-h-12 items-center justify-center rounded-control border border-niebla px-5 font-semibold transition-colors duration-150 hover:bg-tinta-media active:bg-tinta-media';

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
            <p className="max-w-md">
                Faltan menos de 24 horas. Para cancelar, llama al consultorio
                {telefono ? (
                    <>
                        {' '}
                        al{' '}
                        <a
                            href={`tel:${telefono.replace(/[^+\d]/g, '')}`}
                            className="font-semibold whitespace-nowrap underline underline-offset-4"
                        >
                            {telefono}
                        </a>
                    </>
                ) : null}
                .
            </p>
        );
    }

    if (!preguntando) {
        return (
            <button
                type="button"
                onClick={() => setPreguntando(true)}
                className={secundario}
            >
                Cancelar cita
            </button>
        );
    }

    return (
        <Form action={url} method="post" options={{ preserveScroll: true }}>
            {({ processing }) => (
                <>
                    <p
                        ref={pregunta}
                        tabIndex={-1}
                        className="mb-4 text-lg font-semibold outline-none"
                    >
                        ¿Cancelar esta cita? La hora queda libre para otra
                        persona.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Boton procesando={processing} variante="secundario">
                            Sí, cancelar
                        </Boton>
                        <button
                            type="button"
                            onClick={() => setPreguntando(false)}
                            className={secundario}
                        >
                            Conservar la cita
                        </button>
                    </div>
                </>
            )}
        </Form>
    );
}
