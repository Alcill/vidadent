import type { InertiaFormProps } from '@inertiajs/react';
import BuscarPaciente from '@/components/agenda/BuscarPaciente';
import { Error } from '@/components/Avisos';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import type { Ficha } from '@/lib/agenda';
import { telefonoLegible } from '@/lib/citas';
import { limpiar } from '@/lib/recorrido';
import type { EnLaHora } from '@/lib/recorrido';
import { anotar } from '@/routes/agenda/citas';

export type DatosDeFicha = {
    ficha: Ficha | null;
    nueva: boolean;
    nombre: string;
    telefono: string;
};

type Props = {
    form: InertiaFormProps<DatosDeFicha>;
    eleccion: EnLaHora['eleccion'];
    repetidas: Ficha[];
};

export default function Anotar({ form, eleccion, repetidas }: Props) {
    const { data, setData } = form;
    const errores = form.errors as Partial<
        Record<'hora' | 'nombre' | 'telefono' | 'paciente', string>
    >;

    const enviar = (aunqueSeRepita = false, ficha = data.ficha) => {
        form.transform(({ nombre, telefono }) => ({
            ...limpiar(eleccion),
            paciente: ficha?.id ?? null,
            nombre,
            telefono,
            aunque_se_repita: aunqueSeRepita,
        }));
        form.post(anotar.url(), { preserveState: true });
    };

    return (
        <form
            noValidate
            className="alto flex flex-1 flex-col gap-6"
            onSubmit={(e) => {
                e.preventDefault();
                enviar();
            }}
        >
            <Error>{errores.hora}</Error>
            {data.ficha ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="min-w-0 break-words">
                        <span className="block text-4xl font-medium tracking-[-0.03em] lg:text-6xl">
                            {data.ficha.nombre}
                        </span>
                        <span className="mt-2 block text-xl text-suave tabular-nums lg:text-2xl">
                            {telefonoLegible(data.ficha.telefono)}
                        </span>
                    </p>
                    <Boton
                        type="button"
                        variante="velo"
                        onClick={() => setData('ficha', null)}
                    >
                        Cambiar
                    </Boton>
                </div>
            ) : data.nueva ? (
                <>
                    <Campo
                        nombre="nombre"
                        etiqueta="Nombre"
                        autoComplete="off"
                        autoFocus={data.nombre === ''}
                        value={data.nombre}
                        onChange={(e) => setData('nombre', e.target.value)}
                        error={errores.nombre}
                    />
                    <Campo
                        nombre="telefono"
                        etiqueta="Celular"
                        type="tel"
                        autoComplete="off"
                        autoFocus={data.nombre !== ''}
                        value={data.telefono}
                        onChange={(e) => setData('telefono', e.target.value)}
                        error={errores.telefono}
                    />
                    {repetidas.length > 0 && (
                        <div role="alert" className="grid gap-3">
                            <p className="text-xl font-medium lg:text-2xl">
                                Ese celular ya tiene ficha.
                            </p>
                            {repetidas.map((otra) => (
                                <Boton
                                    key={otra.id}
                                    type="button"
                                    variante="blanco"
                                    className="min-w-0 break-words"
                                    onClick={() => {
                                        setData('ficha', otra);
                                        enviar(false, otra);
                                    }}
                                >
                                    Es {otra.nombre}
                                </Boton>
                            ))}
                            <Boton
                                type="button"
                                variante="velo"
                                onClick={() => enviar(true)}
                            >
                                Es otra persona
                            </Boton>
                        </div>
                    )}
                    <button
                        type="button"
                        className="enlace self-start"
                        onClick={() => setData('nueva', false)}
                    >
                        Buscar ficha
                    </button>
                </>
            ) : (
                <BuscarPaciente
                    error={
                        errores.nombre || errores.paciente
                            ? 'Elige un paciente.'
                            : undefined
                    }
                    onElegir={(ficha) => setData('ficha', ficha)}
                    onCrear={(texto) => {
                        const esTelefono = /^[\d\s().+-]+$/.test(texto);
                        form.clearErrors();
                        setData({
                            ficha: null,
                            nueva: true,
                            nombre: esTelefono ? '' : texto,
                            telefono: esTelefono ? texto : '',
                        });
                    }}
                />
            )}
            {(data.ficha || (data.nueva && repetidas.length === 0)) && (
                <Boton
                    tamano="alto"
                    procesando={form.processing}
                    className="mt-auto"
                >
                    Agendar
                </Boton>
            )}
        </form>
    );
}
