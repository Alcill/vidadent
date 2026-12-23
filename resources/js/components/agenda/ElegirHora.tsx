import { useEffect, useState } from 'react';
import { hora as enHora } from '@/lib/agenda';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import { pedir } from '@/lib/pedir';
import { cn } from '@/lib/utils';

type DiaLibre = {
    fecha: string;
    estado: 'libre' | 'completo' | 'cerrado' | 'fuera_de_rango';
    horas: number[];
};

type Props = {
    url: (desde: string) => string | null;
    hoy: string;
    dia: string;
    hora: string;
    version: number;
    error?: string;
    onElegir: (dia: string, hora: string) => void;
};

const estados = {
    libre: 'Con lugar',
    completo: 'Lleno',
    cerrado: 'Cerrado',
    fuera_de_rango: 'Ya pasó',
};

export default function ElegirHora({
    url,
    hoy,
    dia,
    hora,
    version,
    error,
    onElegir,
}: Props) {
    const [desde, setDesde] = useState(dia);
    const [traido, setTraido] = useState<{
        clave: string;
        dias: DiaLibre[] | null;
    }>({ clave: '', dias: [] });
    const direccion = url(desde);
    const clave = `${direccion} ${version}`;

    useEffect(() => {
        if (direccion === null) {
            return;
        }

        const control = new AbortController();

        pedir<{ dias: DiaLibre[] }>(direccion, { signal: control.signal })
            .then(({ dias }) => setTraido({ clave, dias }))
            .catch(() => {
                if (!control.signal.aborted) {
                    setTraido({ clave, dias: null });
                }
            });

        return () => control.abort();
    }, [direccion, clave]);

    const cargando = traido.clave !== clave;
    const elegido = traido.dias?.find(({ fecha }) => fecha === dia);
    const seOcupo =
        !cargando &&
        hora !== '' &&
        elegido !== undefined &&
        !elegido.horas.some((minuto) => enHora(minuto) === hora);

    return (
        <div aria-busy={cargando}>
            <fieldset>
                <legend className="mb-2 font-semibold">Día</legend>
                <div className="tira -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8">
                    {(traido.dias ?? []).map(({ fecha, estado }) => {
                        const { numero, semanaCorta } = partesDelDia(fecha);

                        return (
                            <label
                                key={fecha}
                                className={cn(
                                    'relative grid min-w-16 shrink-0 cursor-pointer place-items-center rounded-control border border-borde px-2 py-2 has-checked:border-tinta has-checked:bg-tinta has-checked:text-blanco has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accion',
                                    estado !== 'libre' &&
                                        'border-dashed text-tinta-suave',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="dia"
                                    aria-label={`${mayuscula(diaLargo(fecha))}, ${estados[estado].toLowerCase()}`}
                                    checked={fecha === dia}
                                    onChange={() => onElegir(fecha, hora)}
                                    className="absolute inset-0 cursor-pointer opacity-0"
                                />
                                <span aria-hidden className="text-sm">
                                    {semanaCorta}
                                </span>
                                <span
                                    aria-hidden
                                    className="font-titular text-2xl leading-none tabular-nums"
                                >
                                    {numero}
                                </span>
                            </label>
                        );
                    })}
                </div>
                <label className="mt-1 flex items-center gap-3">
                    <span>Otra fecha</span>
                    <input
                        type="date"
                        value={dia}
                        min={hoy}
                        max="2099-12-31"
                        onChange={({ target: { value } }) => {
                            if (value.startsWith('20') && value >= hoy) {
                                onElegir(value, hora);
                                setDesde(value);
                            }
                        }}
                        className="min-h-11 rounded-control border border-borde bg-blanco px-3 tabular-nums"
                    />
                </label>
            </fieldset>
            <fieldset className="mt-6">
                <legend className="mb-2 font-semibold">
                    Hora, {diaLargo(dia)}
                </legend>
                {(error ?? seOcupo) && (
                    <p role="alert" className="mb-3 font-medium text-error">
                        {error ?? `A las ${hora} no entra. Elige otra hora.`}
                    </p>
                )}
                {traido.dias === null && (
                    <p role="alert" className="font-medium text-error">
                        No pudimos traer las horas. Revisa tu conexión y elige
                        el día otra vez.
                    </p>
                )}
                {elegido && elegido.horas.length === 0 && (
                    <p className="text-tinta-suave">
                        {elegido.estado === 'libre'
                            ? 'No queda otra hora ese día.'
                            : `${estados[elegido.estado]}.`}{' '}
                        Elige otro día.
                    </p>
                )}
                {!cargando && traido.dias && !elegido && (
                    <button
                        type="button"
                        onClick={() => setDesde(dia)}
                        className="min-h-11 font-semibold underline underline-offset-4"
                    >
                        Ver las horas de ese día
                    </button>
                )}
                <div className="grid min-h-12 grid-cols-4 gap-1.5 sm:grid-cols-5">
                    {elegido?.horas.map((minuto) => {
                        const texto = enHora(minuto);

                        return (
                            <label
                                key={minuto}
                                className="relative grid min-h-12 cursor-pointer place-items-center rounded-control border border-borde text-lg font-semibold tabular-nums hover:bg-fondo has-checked:border-tinta has-checked:bg-tinta has-checked:text-blanco has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accion"
                            >
                                <input
                                    type="radio"
                                    name="hora"
                                    value={texto}
                                    checked={texto === hora}
                                    onChange={() => onElegir(dia, texto)}
                                    className="absolute inset-0 cursor-pointer opacity-0"
                                />
                                {texto}
                            </label>
                        );
                    })}
                </div>
            </fieldset>
        </div>
    );
}
