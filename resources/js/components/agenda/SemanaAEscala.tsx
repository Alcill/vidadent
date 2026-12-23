import { Link } from '@inertiajs/react';
import { Check, TriangleAlert, X } from 'lucide-react';
import type { Ahora, CitaDelDia, Dia, Tramo } from '@/lib/agenda';
import { cierreDe, hora, partesDe } from '@/lib/agenda';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type Props = { dias: Dia[]; rango: Tramo; ahora: Ahora };

const lugar = (rango: Tramo, { inicio, fin }: Tramo) => ({
    top: `calc(var(--minuto) * ${inicio - rango.inicio})`,
    height: `calc(var(--minuto) * ${fin - inicio})`,
});

const estados: Record<CitaDelDia['estado'], string> = {
    reservada: 'reservada',
    atendida: 'atendida',
    no_asistio: 'no asistió',
    cancelada: 'cancelada',
};

function CitaEnSemana({ cita, dia }: { cita: CitaDelDia; dia: string }) {
    const larga = cita.fin - cita.inicio > 30;
    const Icono = cita.porResolver
        ? TriangleAlert
        : { atendida: Check, no_asistio: X, cancelada: X, reservada: null }[
              cita.estado
          ];

    return (
        <Link
            href={agenda({ query: { dia, cita: cita.id } })}
            aria-label={`${hora(cita.inicio)}, ${cita.paciente}, ${cita.servicio}, ${cita.porResolver ? 'por resolver' : estados[cita.estado]}`}
            title={`${hora(cita.inicio)} ${cita.paciente}, ${cita.servicio}`}
            className={cn(
                'block h-full overflow-clip rounded-[0.375rem] px-1.5 py-0.5 text-[0.8125rem] leading-[1.25] hover:outline-2 hover:outline-tinta',
                cita.estado === 'reservada' && 'bg-tinta text-blanco',
                cita.estado === 'atendida' &&
                    'border border-borde bg-blanco text-tinta',
                cita.estado === 'no_asistio' &&
                    'border-2 border-dashed border-borde bg-blanco text-tinta-suave',
                cita.porResolver &&
                    'border-2 border-tinta bg-blanco text-tinta',
            )}
        >
            <span
                className={cn(
                    'wrap-anywhere',
                    larga ? 'line-clamp-4' : 'line-clamp-2',
                )}
            >
                <span className="font-semibold tabular-nums">
                    {hora(cita.inicio)}
                </span>{' '}
                {Icono && (
                    <Icono
                        className="-mt-0.5 mr-0.5 inline size-3.5"
                        strokeWidth={3}
                        aria-hidden
                    />
                )}
                {cita.paciente}
            </span>
        </Link>
    );
}

export default function SemanaAEscala({ dias, rango, ahora }: Props) {
    const horas = Array.from(
        { length: Math.ceil((rango.fin - rango.inicio) / 60) },
        (_, i) => Math.ceil(rango.inicio / 60) * 60 + i * 60,
    ).filter((minuto) => minuto < rango.fin);

    return (
        <div className="semana-a-escala mt-2 hidden grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] gap-x-1.5 lg:grid">
            <div />
            {dias.map(({ fecha }) => {
                const { numero, semana } = partesDelDia(fecha);

                return (
                    <Link
                        key={fecha}
                        href={agenda({ query: { dia: fecha } })}
                        className="rounded-control px-1.5 py-2 hover:bg-blanco"
                    >
                        <span className="block font-titular text-4xl leading-none tracking-[-0.04em] tabular-nums">
                            {numero}
                        </span>
                        <span className="block truncate">
                            {fecha === ahora.fecha ? 'Hoy' : mayuscula(semana)}
                        </span>
                    </Link>
                );
            })}
            <div
                aria-hidden
                className="relative"
                style={{
                    height: `calc(var(--minuto) * ${rango.fin - rango.inicio})`,
                }}
            >
                {horas.map((minuto) => (
                    <span
                        key={minuto}
                        className="absolute left-0 -translate-y-1/2 text-sm text-tinta-suave tabular-nums"
                        style={{
                            top: lugar(rango, { inicio: minuto, fin: minuto })
                                .top,
                        }}
                    >
                        {hora(minuto)}
                    </span>
                ))}
            </div>
            {dias.map((dia) => (
                <div
                    key={dia.fecha}
                    className={cn(
                        'relative',
                        dia.fecha === ahora.fecha && 'z-0',
                    )}
                >
                    {cierreDe(dia) === 'sin-horario' && (
                        <p className="px-1.5 text-[0.9375rem] text-tinta-suave">
                            Cerrado
                        </p>
                    )}
                    {dia.fecha === ahora.fecha &&
                        ahora.minuto >= rango.inicio &&
                        ahora.minuto <= rango.fin && (
                            <span
                                aria-hidden
                                className="pointer-events-none absolute -inset-x-1 z-[5] h-0.5 -translate-y-1/2 bg-tinta"
                                style={{
                                    top: lugar(rango, {
                                        inicio: ahora.minuto,
                                        fin: ahora.minuto,
                                    }).top,
                                }}
                            />
                        )}
                    {partesDe(dia, rango).map((parte) => (
                        <div
                            key={
                                parte.tipo === 'cita'
                                    ? `cita-${parte.cita.id}`
                                    : parte.inicio
                            }
                            className={cn(
                                'absolute inset-x-0',
                                parte.tipo === 'cita' && 'z-10 py-px',
                                parte.tipo === 'libre' &&
                                    'border-t border-fondo bg-blanco',
                                parte.tipo === 'bloqueo' &&
                                    'overflow-clip bg-linea px-1.5 py-1 text-[0.8125rem] leading-[1.15] text-tinta',
                            )}
                            style={lugar(rango, parte)}
                        >
                            {parte.tipo === 'cita' && (
                                <CitaEnSemana
                                    cita={parte.cita}
                                    dia={dia.fecha}
                                />
                            )}
                            {parte.tipo === 'bloqueo' &&
                                (parte.motivo ?? 'Bloqueado')}
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}
