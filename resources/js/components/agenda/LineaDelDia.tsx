import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import EstadoCita from '@/components/agenda/EstadoCita';
import type { CitaDelDia, Dia, Parte, Tramo } from '@/lib/agenda';
import { hora, partesDe } from '@/lib/agenda';
import { marcarCita } from '@/lib/marcar';
import { cn } from '@/lib/utils';

type Props = {
    dia: Dia;
    rango: Tramo;
    minuto: number | null;
    pasado: boolean;
    onAbrir: (cita: CitaDelDia) => void;
    onAnotar: (minuto: number) => void;
    irAAhora: boolean;
};

const alto = (minutos: number) => ({
    height: `calc(var(--minuto) * ${minutos})`,
});

const columnas =
    'grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-x-5';

function useNuevas({ fecha, citas }: Dia): number[] {
    const ids = citas.map(({ id }) => id);
    const [vistas, setVistas] = useState({
        fecha,
        ids,
        nuevas: [] as number[],
    });

    if (vistas.fecha !== fecha) {
        setVistas({ fecha, ids, nuevas: [] });

        return [];
    }

    const llegaron = ids.filter((id) => !vistas.ids.includes(id));

    if (llegaron.length > 0) {
        setVistas({
            fecha,
            ids: [...vistas.ids, ...llegaron],
            nuevas: llegaron,
        });
    }

    return vistas.nuevas;
}

function Franja({
    parte,
    children,
}: {
    parte: Extract<Parte, { tipo: 'descanso' | 'bloqueo' }>;
    children: ReactNode;
}) {
    return (
        <li style={alto(parte.fin - parte.inicio)} className="py-0.5">
            <p
                className={cn(
                    columnas,
                    'h-full rounded-control px-3 py-2 text-tinta-suave sm:px-4',
                    parte.tipo === 'bloqueo' && 'bg-linea text-tinta',
                )}
            >
                <span className="tabular-nums">{hora(parte.inicio)}</span>
                <span className="line-clamp-2 break-words">{children}</span>
            </p>
        </li>
    );
}

function Hueco({
    parte,
    primero,
    hasta,
    seAnota,
    onAnotar,
}: {
    parte: Parte;
    primero: boolean;
    hasta: number;
    seAnota: boolean;
    onAnotar: (minuto: number) => void;
}) {
    const libre = primero && `Libre hasta ${hora(hasta)}`;

    return (
        <li
            style={alto(parte.fin - parte.inicio)}
            className={cn('border-linea', primero ? 'border-t-0' : 'border-t')}
        >
            {seAnota ? (
                <button
                    type="button"
                    aria-label={`Anotar a las ${hora(parte.inicio)}`}
                    onClick={() => onAnotar(parte.inicio)}
                    className={cn(
                        columnas,
                        'group size-full rounded-control px-3 py-2 text-left text-tinta-suave hover:bg-blanco active:bg-blanco sm:px-4',
                    )}
                >
                    <span className="font-medium tabular-nums">
                        {hora(parte.inicio)}
                    </span>
                    <span>
                        <span className="group-hover:hidden group-focus-visible:hidden">
                            {libre}
                        </span>
                        <span className="hidden font-semibold text-tinta group-hover:inline group-focus-visible:inline">
                            Anotar aquí
                        </span>
                    </span>
                </button>
            ) : (
                <p
                    className={cn(
                        columnas,
                        'px-3 py-2 text-tinta-suave sm:px-4',
                    )}
                >
                    <span className="tabular-nums">{hora(parte.inicio)}</span>
                </p>
            )}
        </li>
    );
}

function Bloque({
    cita,
    minuto,
    pasado,
    nueva,
    onAbrir,
}: {
    cita: CitaDelDia;
    minuto: number | null;
    pasado: boolean;
    nueva: boolean;
    onAbrir: () => void;
}) {
    const reservada = cita.estado === 'reservada';
    const actual =
        reservada &&
        minuto !== null &&
        cita.inicio <= minuto &&
        minuto < cita.fin;
    const empezo = pasado || (minuto !== null && cita.inicio <= minuto);
    const sinMarcar = reservada && empezo && !actual;
    const conEstado = !reservada || cita.porResolver || sinMarcar;
    const largo = cita.paciente.length > 36;

    return (
        <li style={alto(cita.fin - cita.inicio)} className="py-0.5">
            <div
                className={cn(
                    'relative flex h-full items-start overflow-clip rounded-control',
                    reservada && 'bg-blanco',
                    actual && 'sobre-tinta bg-tinta text-blanco',
                    (sinMarcar || cita.porResolver) && 'border-2 border-tinta',
                    cita.estado === 'atendida' &&
                        'border border-linea text-tinta-suave',
                    cita.estado === 'no_asistio' &&
                        'border-2 border-dashed border-borde text-tinta-suave',
                    nueva && 'cita-nueva',
                )}
            >
                {actual && minuto !== null && (
                    <span
                        aria-hidden
                        className="absolute top-1.5 left-1 w-[3px] rounded-full bg-blanco sm:left-1.5"
                        style={{
                            height: `calc((100% - 0.75rem) * ${(minuto - cita.inicio) / (cita.fin - cita.inicio)})`,
                        }}
                    />
                )}
                <button
                    type="button"
                    id={`cita-${cita.id}`}
                    onClick={onAbrir}
                    className={cn(
                        columnas,
                        'relative h-full min-w-0 grow content-start rounded-control px-3 text-left active:opacity-75 sm:px-4',
                        largo ? 'py-1' : 'py-1.5',
                        (sinMarcar || cita.porResolver) && '-m-0.5',
                        cita.estado === 'no_asistio' && '-m-0.5',
                        cita.estado === 'atendida' && '-m-px',
                    )}
                >
                    <span className="font-titular text-[1.625rem] leading-none tabular-nums sm:text-[2rem]">
                        {hora(cita.inicio)}
                    </span>
                    <span className="min-w-0">
                        <span
                            className={cn(
                                'font-semibold break-words sm:text-lg sm:leading-[1.2]',
                                largo
                                    ? 'line-clamp-3 text-[0.9375rem] leading-[1.1]'
                                    : 'line-clamp-2 text-[1.0625rem] leading-[1.2]',
                            )}
                        >
                            {cita.paciente}
                        </span>
                        <span
                            className={cn(
                                'mt-0.5 flex flex-wrap gap-x-2.5 overflow-clip text-[0.9375rem] leading-[1.2]',
                                conEstado ? 'h-[1.2em]' : 'max-h-[2.4em]',
                            )}
                        >
                            {nueva && (
                                <span className="font-semibold">Nueva</span>
                            )}
                            {conEstado && (
                                <span className="font-semibold">
                                    <EstadoCita
                                        estado={cita.estado}
                                        porResolver={cita.porResolver}
                                        sinMarcar={sinMarcar}
                                    />
                                </span>
                            )}
                            <span className="min-w-0 truncate">
                                {cita.servicio}
                            </span>
                        </span>
                    </span>
                </button>
                {reservada && empezo && (
                    <button
                        type="button"
                        aria-label={`Marcar atendida, ${cita.paciente}`}
                        onClick={() => marcarCita(cita.id, 'atendida')}
                        className={cn(
                            'relative m-1.5 inline-flex min-h-11 shrink-0 items-center self-start rounded-control px-3 text-[0.9375rem] font-semibold transition-transform duration-150 ease-salida active:scale-[0.97] motion-reduce:transform-none sm:px-4',
                            actual
                                ? 'bg-blanco text-tinta'
                                : 'border border-borde hover:bg-fondo',
                        )}
                    >
                        Atendida
                    </button>
                )}
            </div>
        </li>
    );
}

export default function LineaDelDia({
    dia,
    rango,
    minuto,
    pasado,
    onAbrir,
    onAnotar,
    irAAhora,
}: Props) {
    const marca = useRef<HTMLDivElement>(null);
    const nuevas = useNuevas(dia);
    const partes = partesDe(dia, rango);
    const conLinea =
        minuto !== null && minuto >= rango.inicio && minuto <= rango.fin;
    const dentroDeCita =
        minuto !== null &&
        dia.citas.some(
            ({ inicio, fin, estado }) =>
                estado === 'reservada' && inicio <= minuto && minuto < fin,
        );

    useEffect(() => {
        const linea = marca.current?.getBoundingClientRect().top;

        if (
            irAAhora &&
            linea !== undefined &&
            window.scrollY === 0 &&
            window.matchMedia('(min-width: 64rem)').matches &&
            linea > window.innerHeight * 0.75
        ) {
            window.scrollTo({ top: linea - window.innerHeight * 0.45 });
        }
    }, [dia.fecha, irAAhora]);

    const llegada = dia.citas.find(({ id }) => id === nuevas[0]);

    return (
        <div className="linea-del-dia relative">
            <p role="status" className="sr-only">
                {llegada &&
                    `Cita nueva a las ${hora(llegada.inicio)}, ${llegada.paciente}.`}
            </p>
            <ol aria-label="Citas y horas del día">
                {partes.map((parte, i) => {
                    if (parte.tipo === 'cita') {
                        return (
                            <Bloque
                                key={`cita-${parte.cita.id}`}
                                cita={parte.cita}
                                minuto={minuto}
                                pasado={pasado}
                                nueva={nuevas.includes(parte.cita.id)}
                                onAbrir={() => onAbrir(parte.cita)}
                            />
                        );
                    }

                    if (parte.tipo !== 'libre') {
                        return (
                            <Franja key={parte.inicio} parte={parte}>
                                {parte.tipo === 'bloqueo'
                                    ? `Bloqueado hasta ${hora(parte.fin)}${parte.motivo ? `, ${parte.motivo}` : ''}`
                                    : `Descanso hasta ${hora(parte.fin)}`}
                            </Franja>
                        );
                    }

                    const seAnota =
                        !pasado && (minuto === null || parte.inicio >= minuto);
                    const sigue = partes.findIndex(
                        ({ tipo }, j) => j > i && tipo !== 'libre',
                    );
                    const anterior = partes[i - 1];

                    return (
                        <Hueco
                            key={parte.inicio}
                            parte={parte}
                            primero={
                                anterior?.tipo !== 'libre' ||
                                (seAnota &&
                                    minuto !== null &&
                                    anterior.inicio < minuto)
                            }
                            hasta={
                                (sigue === -1
                                    ? partes.at(-1)
                                    : partes[sigue - 1]
                                )?.fin ?? rango.fin
                            }
                            seAnota={seAnota}
                            onAnotar={onAnotar}
                        />
                    );
                })}
            </ol>
            {conLinea && (
                <div
                    ref={marca}
                    className={cn(
                        'pointer-events-none absolute inset-x-0 flex -translate-y-1/2 items-center',
                        dentroDeCita && 'opacity-0',
                    )}
                    style={{
                        top: `calc(var(--minuto) * ${minuto - rango.inicio})`,
                    }}
                >
                    <span aria-hidden className="h-0.5 grow bg-tinta" />
                    <span className="rounded-control bg-tinta px-2 py-1 text-sm leading-none font-semibold text-blanco tabular-nums">
                        <span className="sr-only">Hora actual, </span>
                        {hora(minuto)}
                    </span>
                </div>
            )}
        </div>
    );
}
