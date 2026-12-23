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
            <ul className="border-t border-linea">
                {dias.map((nombre, i) => {
                    const dia = i + 1;
                    const delDia = form.data.tramos
                        .map((tramo, indice) => ({ ...tramo, indice }))
                        .filter((tramo) => tramo.dia === dia);
                    const error = errores[`dia_${dia}`];

                    return (
                        <li
                            key={nombre}
                            className="grid gap-3 border-b border-linea py-4 md:grid-cols-[9rem_minmax(0,24rem)_auto] md:items-start md:gap-6"
                        >
                            <h3 className="font-titular text-2xl leading-none tracking-[-0.02em] md:pt-3">
                                {nombre}
                            </h3>
                            <div className="grid gap-3">
                                {delDia.length === 0 && (
                                    <p className="text-tinta-suave md:pt-3">
                                        Cerrado
                                    </p>
                                )}
                                {delDia.map(({ indice, desde, hasta }, n) => (
                                    <div
                                        key={indice}
                                        role="group"
                                        aria-label={`${nombre}, tramo ${n + 1}`}
                                        className="grid grid-cols-[1fr_auto_1fr_3rem] items-center gap-2"
                                    >
                                        <Selector
                                            nombre={`desde-${indice}`}
                                            etiqueta="Desde"
                                            etiquetaOculta
                                            className="text-lg font-semibold"
                                            value={desde}
                                            onChange={(e) =>
                                                cambiar(indice, {
                                                    desde: e.target.value,
                                                })
                                            }
                                        >
                                            {horas.map((hora) => (
                                                <option key={hora}>
                                                    {hora}
                                                </option>
                                            ))}
                                        </Selector>
                                        <span aria-hidden>a</span>
                                        <Selector
                                            nombre={`hasta-${indice}`}
                                            etiqueta="Hasta"
                                            etiquetaOculta
                                            className="text-lg font-semibold"
                                            value={hasta}
                                            onChange={(e) =>
                                                cambiar(indice, {
                                                    hasta: e.target.value,
                                                })
                                            }
                                        >
                                            {horas.map((hora) => (
                                                <option key={hora}>
                                                    {hora}
                                                </option>
                                            ))}
                                        </Selector>
                                        <button
                                            type="button"
                                            aria-label={`Quitar tramo ${n + 1} del ${nombre.toLowerCase()}`}
                                            onClick={() =>
                                                form.setData(
                                                    'tramos',
                                                    form.data.tramos.filter(
                                                        (_, j) => j !== indice,
                                                    ),
                                                )
                                            }
                                            className="grid size-12 place-items-center rounded-control text-tinta-suave hover:bg-blanco hover:text-tinta"
                                        >
                                            <X className="size-5" aria-hidden />
                                        </button>
                                    </div>
                                ))}
                                {error && (
                                    <p
                                        role="alert"
                                        className="text-sm font-medium text-error"
                                    >
                                        {error}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                aria-label={`Agregar tramo al ${nombre.toLowerCase()}`}
                                onClick={() => agregar(dia)}
                                className="inline-flex min-h-12 items-center gap-1.5 justify-self-start rounded-control pr-2 font-semibold underline-offset-4 hover:underline"
                            >
                                <Plus className="size-5" aria-hidden />
                                Agregar tramo
                            </button>
                        </li>
                    );
                })}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Boton
                    procesando={form.processing}
                    className="w-full sm:w-auto"
                >
                    Guardar horario
                </Boton>
                {form.isDirty && (
                    <p role="status" className="text-tinta-suave">
                        Tienes cambios sin guardar.
                    </p>
                )}
            </div>
        </form>
    );
}
