import { useForm } from '@inertiajs/react';
import { useRef } from 'react';
import { Error } from '@/components/Avisos';
import Boton, { BotonWhatsapp } from '@/components/Boton';
import Campo from '@/components/Campo';
import Enlace from '@/components/Enlace';
import type { EnLaHora, Ir } from '@/lib/recorrido';
import { limpiar } from '@/lib/recorrido';
import { confirmar } from '@/routes/reservar';

type Props = {
    recorrido: EnLaHora;
    ir: Ir;
    persona?: string | null;
    datos?: { nombre: string; celular: string } | null;
    whatsapp?: string | null;
};

export default function DatosDelPaciente({
    recorrido,
    ir,
    persona,
    datos,
    whatsapp,
}: Props) {
    const { servicio, dia, hora } = recorrido.eleccion;
    const formulario = useRef<HTMLFormElement>(null);
    const form = useForm('datos-de-la-cita', {
        nombre: datos?.nombre ?? '',
        celular: datos?.celular ?? '',
        asunto: '',
    });
    const errores = form.errors as Partial<
        Record<'nombre' | 'celular' | 'asunto' | 'tope' | 'limite', string>
    >;
    const freno = errores.tope ?? errores.limite;

    return (
        <form
            ref={formulario}
            noValidate
            className="alto grid gap-6"
            onSubmit={(e) => {
                e.preventDefault();
                form.post(
                    confirmar.url({
                        query: limpiar({ servicio, dia, hora }),
                    }),
                    {
                        onError: ({ nombre, celular }) => {
                            const campo = nombre
                                ? 'nombre'
                                : celular
                                  ? 'celular'
                                  : null;

                            if (campo) {
                                formulario.current
                                    ?.querySelector<HTMLElement>(`#${campo}`)
                                    ?.focus();
                            }
                        },
                    },
                );
            }}
        >
            {(freno ?? errores.asunto) && (
                <div>
                    <Error>{freno ?? errores.asunto}</Error>
                    {freno && whatsapp && (
                        <BotonWhatsapp
                            href={whatsapp}
                            variante="blanco"
                            className="w-full"
                        />
                    )}
                </div>
            )}
            {persona ? (
                <p className="text-4xl font-medium tracking-[-0.03em] break-words lg:text-6xl">
                    {persona}
                </p>
            ) : (
                <>
                    <Campo
                        nombre="nombre"
                        etiqueta="Nombre"
                        autoComplete="name"
                        autoCapitalize="words"
                        enterKeyHint="next"
                        maxLength={255}
                        value={form.data.nombre}
                        onChange={(e) => form.setData('nombre', e.target.value)}
                        error={errores.nombre}
                    />
                    <Campo
                        nombre="celular"
                        etiqueta="Celular"
                        type="tel"
                        autoComplete="tel"
                        enterKeyHint="done"
                        maxLength={40}
                        value={form.data.celular}
                        onChange={(e) =>
                            form.setData('celular', e.target.value)
                        }
                        error={errores.celular}
                    />
                    <div aria-hidden className="absolute -left-[999rem]">
                        <label htmlFor="asunto">Asunto</label>
                        <input
                            id="asunto"
                            name="asunto"
                            tabIndex={-1}
                            autoComplete="off"
                            value={form.data.asunto}
                            onChange={(e) =>
                                form.setData('asunto', e.target.value)
                            }
                        />
                    </div>
                </>
            )}
            <Boton
                tamano="alto"
                procesando={form.processing}
                className="mt-4 lg:mt-10"
            >
                Agendar
            </Boton>
            <Enlace
                href={ir({ servicio, dia })}
                preserveState
                className="justify-self-center"
            >
                Volver
            </Enlace>
        </form>
    );
}
