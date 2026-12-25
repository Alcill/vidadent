import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Dialogo from '@/components/Dialogo';
import type { Choque } from '@/components/DialogoChoque';
import DialogoChoque from '@/components/DialogoChoque';
import FilaDelDia from '@/components/horario/FilaDelDia';
import type { Horas, Lado, TramoGuardado } from '@/lib/horario';
import { escalaDelHorario, juntar, masCercano, separar } from '@/lib/horario';
import { useSalirSinGuardar } from '@/lib/salir';
import { guardar } from '@/routes/horarios';

const nombres = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo',
];

const HORA = 60;
const DIA = 24 * HORA;

export default function SemanaHorario({ tramos }: { tramos: TramoGuardado[] }) {
    const form = useForm({ tramos });
    const errores = form.errors as Record<string, string | undefined>;
    const dias = separar(form.data.tramos);

    const [escala, setEscala] = useState(() => escalaDelHorario(dias));
    const [apagados, setApagados] = useState<Record<number, Horas[]>>({});
    const [choque, setChoque] = useState<Choque | null>(null);
    const salida = useSalirSinGuardar(form.isDirty && !form.processing);

    const enviar = (confirmadas: number[] = []) => {
        form.transform((datos) => ({ ...datos, confirmadas }));
        form.put(guardar.url(), {
            preserveScroll: ({ props }) => !props.aviso,
            onSuccess: ({ props }) => {
                setChoque((props.choque as Choque | null) ?? null);

                if (!props.choque) {
                    form.setDefaults();
                    setApagados({});
                }
            },
        });
    };

    const cambiar = (dia: number, nuevos: Horas[]) => {
        if (nuevos.length === 0) {
            setApagados({ ...apagados, [dia]: dias[dia] });
        }

        const semana = dias.with(dia, nuevos);
        const { desde, hasta } = escalaDelHorario(semana);

        form.clearErrors();
        form.setData('tramos', juntar(semana));

        // No se achica mientras cambia
        if (
            nuevos.some((t) => t.desde < escala.desde || t.hasta > escala.hasta)
        ) {
            setEscala({
                desde: Math.min(escala.desde, desde),
                hasta: Math.max(escala.hasta, hasta),
            });
        }
    };

    const ampliar = (lado: Lado): number => {
        const nueva = {
            desde: Math.max(0, escala.desde - (lado === 'desde' ? HORA : 0)),
            hasta: Math.min(DIA, escala.hasta + (lado === 'hasta' ? HORA : 0)),
        };
        setEscala(nueva);

        return nueva[lado];
    };

    return (
        <form
            noValidate
            className="contents"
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
            <Dialogo
                abierto={salida.pregunta}
                titulo="No guardaste el horario"
                onCerrar={salida.quedarse}
                acciones={
                    <>
                        <Boton
                            type="button"
                            variante="velo"
                            onClick={salida.salir}
                        >
                            Salir sin guardar
                        </Boton>
                        <Boton type="button" onClick={salida.quedarse}>
                            Seguir aquí
                        </Boton>
                    </>
                }
            >
                {null}
            </Dialogo>
            <ul className="renglones">
                {nombres.map((nombre, dia) => (
                    <FilaDelDia
                        key={nombre}
                        nombre={nombre}
                        tramos={dias[dia]}
                        escala={escala}
                        error={errores[`dia_${dia + 1}`]}
                        onCambiar={(nuevos) => cambiar(dia, nuevos)}
                        onPrender={(abierto) =>
                            cambiar(
                                dia,
                                abierto
                                    ? (apagados[dia] ?? masCercano(dias, dia))
                                    : [],
                            )
                        }
                        onAmpliar={ampliar}
                    />
                ))}
            </ul>
            <Boton
                procesando={form.processing}
                disabled={!form.isDirty || form.processing}
                className="guardar"
            >
                Guardar
            </Boton>
        </form>
    );
}
