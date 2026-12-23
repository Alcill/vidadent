import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import BuscarPaciente from '@/components/agenda/BuscarPaciente';
import ElegirHora from '@/components/agenda/ElegirHora';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import type { Ficha } from '@/lib/agenda';
import { diaCorto, telefonoLegible } from '@/lib/agenda';
import type { Servicio } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { horas } from '@/routes/agenda';
import { anotar } from '@/routes/agenda/citas';

type Props = {
    servicios: Servicio[];
    dia: string;
    hora: string;
    hoy: string;
};

const enlace =
    'min-h-11 font-semibold underline decoration-1 underline-offset-4 hover:decoration-2';

export default function Anotar({ servicios, dia, hora, hoy }: Props) {
    const [ficha, setFicha] = useState<Ficha | null>(null);
    const [nueva, setNueva] = useState(false);
    const [repetidas, setRepetidas] = useState<Ficha[]>([]);
    const [version, setVersion] = useState(0);
    const form = useForm({
        servicio: (
            servicios.find(({ nombre }) => /^consulta/i.test(nombre)) ??
            servicios[0]
        )?.id,
        dia,
        hora,
        paciente: null as number | null,
        nombre: '',
        telefono: '',
    });
    const { data, setData, errors } = form;

    const enviar = (aunqueSeRepita = false, usar = ficha) => {
        form.transform((datos) => ({
            ...datos,
            paciente: usar?.id ?? null,
            aunque_se_repita: aunqueSeRepita,
        }));
        form.post(anotar.url(), {
            preserveState: true,
            preserveScroll: true,
            onSuccess: ({ props }) =>
                setRepetidas((props.repetidas as Ficha[] | null) ?? []),
            onError: () => setVersion((v) => v + 1),
        });
    };

    const crear = (texto: string) => {
        const esTelefono = /^[\d\s().+-]+$/.test(texto);
        setNueva(true);
        setRepetidas([]);
        setData((datos) => ({
            ...datos,
            nombre: esTelefono ? '' : texto,
            telefono: esTelefono ? texto : '',
        }));
    };

    if (servicios.length === 0) {
        return (
            <p className="py-6 text-lg">
                No hay servicios activos. Activa uno en Servicios para anotar
                citas.
            </p>
        );
    }

    return (
        <form
            noValidate
            className="flex grow flex-col gap-7 pt-2"
            onSubmit={(e) => {
                e.preventDefault();
                enviar();
            }}
        >
            {ficha ? (
                <div>
                    <p className="mb-1.5 font-semibold">Paciente</p>
                    <div className="flex items-center justify-between gap-4 rounded-control bg-fondo px-4 py-2">
                        <p className="min-w-0 break-words">
                            <span className="block text-lg font-semibold">
                                {ficha.nombre}
                            </span>
                            <span className="text-tinta-suave tabular-nums">
                                {telefonoLegible(ficha.telefono)}
                            </span>
                        </p>
                        <button
                            type="button"
                            onClick={() => setFicha(null)}
                            className={enlace}
                        >
                            Cambiar
                        </button>
                    </div>
                </div>
            ) : nueva ? (
                <fieldset className="grid gap-4">
                    <div className="flex items-center justify-between">
                        <legend className="float-left font-semibold">
                            Ficha nueva
                        </legend>
                        <button
                            type="button"
                            onClick={() => setNueva(false)}
                            className={enlace}
                        >
                            Buscar otra vez
                        </button>
                    </div>
                    <Campo
                        nombre="nombre"
                        etiqueta="Nombre y apellido"
                        autoComplete="off"
                        autoFocus={data.nombre === ''}
                        value={data.nombre}
                        onChange={(e) => setData('nombre', e.target.value)}
                        error={errors.nombre}
                    />
                    <Campo
                        nombre="telefono"
                        etiqueta="Teléfono"
                        type="tel"
                        autoComplete="off"
                        autoFocus={data.nombre !== ''}
                        value={data.telefono}
                        onChange={(e) => {
                            setData('telefono', e.target.value);
                            setRepetidas([]);
                        }}
                        error={errors.telefono}
                    />
                    {repetidas.length > 0 && (
                        <div
                            role="alert"
                            className="rounded-control border-2 border-tinta px-4 py-3"
                        >
                            <p className="font-semibold">
                                Ese teléfono ya tiene ficha. ¿Es la misma
                                persona?
                            </p>
                            <ul className="my-2">
                                {repetidas.map((otra) => (
                                    <li key={otra.id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setFicha(otra);
                                                setRepetidas([]);
                                                enviar(false, otra);
                                            }}
                                            className={`${enlace} text-left break-words`}
                                        >
                                            Sí, anotar a {otra.nombre}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            <Boton
                                type="button"
                                variante="secundario"
                                onClick={() => enviar(true)}
                            >
                                No, crear otra ficha
                            </Boton>
                        </div>
                    )}
                </fieldset>
            ) : (
                <BuscarPaciente
                    error={
                        errors.nombre || errors.paciente
                            ? 'Elige un paciente o crea su ficha.'
                            : undefined
                    }
                    onElegir={setFicha}
                    onCrear={crear}
                />
            )}
            <fieldset>
                <legend className="mb-2 font-semibold">Servicio</legend>
                <div className="flex flex-wrap gap-1.5">
                    {servicios.map((servicio) => (
                        <label
                            key={servicio.id}
                            className="relative inline-flex min-h-12 max-w-full cursor-pointer items-center gap-2 rounded-control border border-borde px-3.5 py-1.5 hover:bg-fondo has-checked:border-tinta has-checked:bg-tinta has-checked:text-blanco has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accion"
                        >
                            <input
                                type="radio"
                                name="servicio"
                                checked={data.servicio === servicio.id}
                                onChange={() =>
                                    setData('servicio', servicio.id)
                                }
                                className="absolute inset-0 cursor-pointer opacity-0"
                            />
                            <span className="min-w-0 font-semibold break-words">
                                {servicio.nombre}
                            </span>
                            <span className="shrink-0 text-sm tabular-nums">
                                {duracion(servicio.duracion)}
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <ElegirHora
                url={(desde) =>
                    horas.url({
                        query: { servicio: data.servicio, dia: desde },
                    })
                }
                hoy={hoy}
                dia={data.dia}
                hora={data.hora}
                version={version}
                error={errors.hora}
                onElegir={(otroDia, otraHora) => {
                    form.clearErrors('hora');
                    setData((datos) => ({
                        ...datos,
                        dia: otroDia,
                        hora: otraHora,
                    }));
                }}
            />
            <div className="sticky bottom-0 -mx-5 mt-auto bg-blanco px-5 py-3 sm:-mx-8 sm:px-8">
                <Boton
                    procesando={form.processing}
                    className="min-h-14 w-full text-lg"
                >
                    {data.hora
                        ? `Anotar, ${diaCorto(data.dia)} a las ${data.hora}`
                        : 'Anotar cita'}
                </Boton>
            </div>
        </form>
    );
}
