import { Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import type { Ahora, CitaDelDia, Dia } from '@/lib/agenda';
import { cierreDe, estados, hora } from '@/lib/agenda';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import type { Escala } from '@/lib/escala';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type Props = {
    dias: Dia[];
    escala: Escala;
    ahora: Ahora;
    sigue: number | undefined;
};

function CitaEnSemana({
    cita,
    dia,
    ahora,
    sigue,
}: {
    cita: CitaDelDia;
    dia: string;
    ahora: Ahora;
    sigue: boolean;
}) {
    const paso =
        dia < ahora.fecha || (dia === ahora.fecha && cita.fin <= ahora.minuto);
    const corta = cita.fin - cita.inicio <= 30;

    return (
        <Link
            href={agenda({ query: { dia, cita: cita.id } })}
            aria-label={`${hora(cita.inicio)}, ${cita.paciente}, ${cita.servicio}, ${cita.porResolver ? 'por resolver' : estados[cita.estado].toLowerCase()}`}
            title={`${hora(cita.inicio)} ${cita.paciente}, ${cita.servicio}`}
            className="cita-en-semana"
            data-aspecto={
                sigue
                    ? 'sigue'
                    : cita.porResolver
                      ? 'resolver'
                      : paso || cita.estado !== 'reservada'
                        ? 'pasada'
                        : 'viva'
            }
        >
            <span className="font-semibold tabular-nums">
                {hora(cita.inicio)}
            </span>
            <span
                className={cn(
                    'min-w-0 break-words',
                    corta ? 'truncate' : 'overflow-clip',
                    cita.estado === 'no_asistio' && 'line-through',
                )}
            >
                {cita.paciente}
            </span>
        </Link>
    );
}

export default function SemanaAEscala({ dias, escala, ahora, sigue }: Props) {
    const { rango, activos, saltos, lugar } = escala;
    const atiende = (minuto: number) =>
        dias.some(({ tramos, citas }) =>
            [...tramos, ...citas].some(
                (tramo) => tramo.inicio <= minuto && minuto < tramo.fin,
            ),
        );
    const horas = Array.from(
        { length: Math.ceil((rango.fin - rango.inicio) / 60) },
        (_, i) => Math.ceil(rango.inicio / 60) * 60 + i * 60,
    ).filter((minuto) => minuto < rango.fin && atiende(minuto));

    return (
        <div
            className="semana-a-escala"
            style={
                {
                    '--minutos': activos,
                    '--saltos': saltos,
                    '--dias': dias.length,
                } as CSSProperties
            }
        >
            <div aria-hidden className="columna">
                <div className="cabecera" />
                <div className="cuerpo">
                    {horas.map((minuto) => (
                        <span
                            key={minuto}
                            className="absolute left-0 text-sm text-suave tabular-nums"
                            style={{
                                top: lugar({ inicio: minuto, fin: minuto }).top,
                            }}
                        >
                            {hora(minuto)}
                        </span>
                    ))}
                </div>
            </div>
            {dias.map((dia) => {
                const { numero, semanaCorta } = partesDelDia(dia.fecha);
                const esHoy = dia.fecha === ahora.fecha;

                return (
                    <div
                        key={dia.fecha}
                        className="columna"
                        data-hoy={esHoy || undefined}
                    >
                        <Link
                            href={agenda({ query: { dia: dia.fecha } })}
                            aria-label={mayuscula(diaLargo(dia.fecha))}
                            className="cabecera rounded-2xl hover:bg-velo"
                        >
                            <span
                                className={cn(
                                    'text-3xl font-medium tracking-[-0.04em] tabular-nums',
                                    !esHoy && 'text-suave',
                                )}
                            >
                                {numero}
                            </span>
                            <span>
                                {esHoy
                                    ? 'Hoy'
                                    : mayuscula(semanaCorta.replace('.', ''))}
                            </span>
                        </Link>
                        <div className="cuerpo">
                            {cierreDe(dia) === 'sin-horario' && (
                                <p className="text-center text-suave">
                                    Cerrado
                                </p>
                            )}
                            {dia.bloqueos.map((bloqueo) => {
                                const inicio = Math.max(
                                    bloqueo.inicio,
                                    rango.inicio,
                                );
                                const fin = Math.min(bloqueo.fin, rango.fin);

                                return (
                                    inicio < fin && (
                                        <p
                                            key={bloqueo.id}
                                            className="rayado absolute inset-x-0 overflow-clip rounded-xl px-2 py-1 text-sm break-words"
                                            style={lugar({ inicio, fin })}
                                        >
                                            {bloqueo.motivo ?? 'Bloqueado'}
                                        </p>
                                    )
                                );
                            })}
                            {dia.citas.map((cita) => (
                                <div
                                    key={cita.id}
                                    className="absolute inset-x-0 pb-[3px]"
                                    style={lugar(cita)}
                                >
                                    <CitaEnSemana
                                        cita={cita}
                                        dia={dia.fecha}
                                        ahora={ahora}
                                        sigue={cita.id === sigue}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
