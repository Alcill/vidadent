import { useForm } from '@inertiajs/react';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import type { Choque } from '@/components/DialogoChoque';
import DialogoChoque from '@/components/DialogoChoque';
import Selector from '@/components/Selector';
import { horas } from '@/lib/horas';
import { guardar } from '@/routes/horarios';

export type Tramo = { dia: number; desde: string; hasta: string };

const dias = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo',
];

type Props = { tramos: Tramo[] };

export default function SemanaHorario({ tramos }: Props) {
    const form = useForm({ tramos });
    const errores = form.errors as Record<string, string | undefined>;

    const [choque, setChoque] = useState<Choque | null>(null);

    const enviar = (confirmadas: number[] = []) => {
        form.transform((datos) => ({ ...datos, confirmadas }));
        form.put(guardar.url(), {
            preserveScroll: ({ props }) => !props.aviso,
            onSuccess: ({ props }) => {
                setChoque((props.choque as Choque | null) ?? null);

                if (!props.choque) {
                    form.setDefaults();
                }
            },
        });
    };

    const cambiar = (indice: number, cambio: Partial<Tramo>) =>
        form.setData(
            'tramos',
            form.data.tramos.map((tramo, i) =>
                i === indice ? { ...tramo, ...cambio } : tramo,
            ),
        );

    const agregar = (dia: number) => {
        const ultimo = form.data.tramos.filter((t) => t.dia === dia).at(-1);
        const desde = Math.min(
            ultimo ? horas.indexOf(ultimo.hasta) + 4 : 16,
            horas.length - 2,
        );
        const hasta = Math.min(desde + 8, horas.length - 1);

        form.setData('tramos', [
            ...form.data.tramos,
            { dia, desde: horas[desde], hasta: horas[hasta] },
        ]);
    };

    return (
        <form
            noValidate
            className="flex flex-1 flex-col"
            onSubmit={(e) => {
                e.preventDefault();
                enviar();
            }}
        >
            <DialogoChoque
                choque={choque}
                procesando={form.processing}
                onCerrar={() => setChoque(null)}
                onConfirmar={({ citas }) => enviar(citas.map((c) => c.id))}
            />
            <ul className="filas flex-1">
                {dias.map((nombre, i) => {
                    const dia = i + 1;
                    const delDia = form.data.tramos
                        .map((tramo, indice) => ({ ...tramo, indice }))
                        .filter((tramo) => tramo.dia === dia);
                    const error = errores[`dia_${dia}`];

                    return (
                        <li key={nombre}>
                            <div className="fila fila-horario grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 py-2.5 md:grid-cols-[8rem_minmax(0,1fr)_auto]">
                                <h2 className="text-[1.375rem] font-semibold tracking-[-0.02em] lg:text-2xl">
                                    {nombre}
                                </h2>
                                <button
                                    type="button"
                                    aria-label={`Agregar tramo al ${nombre.toLowerCase()}`}
                                    onClick={() => agregar(dia)}
                                    className="redondo md:order-last"
                                >
                                    <Plus className="size-6" aria-hidden />
                                </button>
                                <div className="col-span-2 flex flex-wrap items-center gap-x-6 gap-y-2 md:col-span-1">
                                    {delDia.length === 0 && (
                                        <p className="text-lg text-suave">
                                            Cerrado
                                        </p>
                                    )}
                                    {delDia.map(
                                        ({ indice, desde, hasta }, n) => (
                                            <div
                                                key={indice}
                                                role="group"
                                                aria-label={`${nombre}, tramo ${n + 1}`}
                                                className="flex min-w-0 items-center gap-1.5"
                                            >
                                                {(
                                                    ['desde', 'hasta'] as const
                                                ).map((lado) => (
                                                    <Selector
                                                        key={lado}
                                                        nombre={`${lado}-${indice}`}
                                                        etiqueta={
                                                            lado === 'desde'
                                                                ? 'Desde'
                                                                : 'Hasta'
                                                        }
                                                        etiquetaOculta
                                                        className="min-h-12 w-auto pr-9 pl-3 text-lg font-medium lg:text-xl"
                                                        value={
                                                            lado === 'desde'
                                                                ? desde
                                                                : hasta
                                                        }
                                                        onChange={(e) =>
                                                            cambiar(indice, {
                                                                [lado]: e.target
                                                                    .value,
                                                            })
                                                        }
                                                    >
                                                        {horas.map((hora) => (
                                                            <option key={hora}>
                                                                {hora}
                                                            </option>
                                                        ))}
                                                    </Selector>
                                                ))}
                                                <button
                                                    type="button"
                                                    aria-label={`Quitar tramo ${n + 1} del ${nombre.toLowerCase()}`}
                                                    onClick={() =>
                                                        form.setData(
                                                            'tramos',
                                                            form.data.tramos.filter(
                                                                (_, j) =>
                                                                    j !==
                                                                    indice,
                                                            ),
                                                        )
                                                    }
                                                    className="redondo bg-transparent text-suave"
                                                >
                                                    <X
                                                        className="size-5"
                                                        aria-hidden
                                                    />
                                                </button>
                                            </div>
                                        ),
                                    )}
                                    {error && (
                                        <p
                                            role="alert"
                                            className="w-full font-medium text-error"
                                        >
                                            {error}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <Boton
                tamano="medio"
                variante={form.isDirty ? 'azul' : 'velo'}
                procesando={form.processing}
                className="mt-4"
            >
                Guardar
            </Boton>
        </form>
    );
}
