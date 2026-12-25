import { Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import type { Ahora, CitaDelDia, Dia, Tramo } from '@/lib/agenda';
import { cierreDe, estadoDe, hora } from '@/lib/agenda';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import type { Escala } from '@/lib/escala';
import { nombresCortos } from '@/lib/nombres';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';

type Props = {
    dias: Dia[];
    escala: Escala;
    ahora: Ahora;
    sigue: number | undefined;
};

const MEDIA_HORA = 30;

function aspecto(cita: CitaDelDia, paso: boolean, sigue: boolean): string {
    if (sigue) {
        return 'sigue';
    }

    if (cita.porResolver) {
        return 'resolver';
    }

    return paso || cita.estado !== 'reservada' ? 'pasada' : 'viva';
}

export default function SemanaAEscala({ dias, escala, ahora, sigue }: Props) {
    const { rango, total, horas, lugar } = escala;
    const lugarDe = (tramo: Tramo): CSSProperties => {
        const { desde, largo } = lugar(tramo);

        return { top: `${desde}%`, height: `${largo}%` };
    };

    return (
        <div
            className="grilla"
            style={
                {
                    '--dias': dias.length,
                    '--medias': total / MEDIA_HORA,
                } as CSSProperties
            }
        >
            <div className="grilla-dias">
                <span />
                {dias.map(({ fecha }) => {
                    const { numero, semanaCorta } = partesDelDia(fecha);
                    const esHoy = fecha === ahora.fecha;

                    return (
                        <Link
                            key={fecha}
                            href={agenda({ query: { dia: fecha } })}
                            aria-label={mayuscula(diaLargo(fecha))}
                            data-hoy={esHoy || undefined}
                            data-paso={fecha < ahora.fecha || undefined}
                        >
                            {numero}{' '}
                            <span>
                                {esHoy ? 'Hoy' : mayuscula(semanaCorta)}
                            </span>
                        </Link>
                    );
                })}
            </div>
            <div className="grilla-baja">
                <div className="grilla-cuerpo">
                    <div aria-hidden className="relative">
                        {horas.map((minuto) => (
                            <span
                                key={minuto}
                                className="grilla-hora"
                                style={{
                                    top: `${lugar({ inicio: minuto, fin: minuto }).desde}%`,
                                }}
                            >
                                {hora(minuto)}
                            </span>
                        ))}
                    </div>
                    {dias.map((dia) => {
                        const cortos = nombresCortos(
                            dia.citas.map(({ paciente }) => paciente),
                        );

                        return (
                            <div
                                key={dia.fecha}
                                className="relative"
                                data-hoy={
                                    dia.fecha === ahora.fecha || undefined
                                }
                            >
                                {cierreDe(dia) === 'sin-horario' && (
                                    <p className="pt-2 text-center text-tenue">
                                        Cerrado
                                    </p>
                                )}
                                {dia.bloqueos.map((bloqueo) => {
                                    const inicio = Math.max(
                                        bloqueo.inicio,
                                        rango.inicio,
                                    );
                                    const fin = Math.min(
                                        bloqueo.fin,
                                        rango.fin,
                                    );

                                    return (
                                        inicio < fin && (
                                            <p
                                                key={bloqueo.id}
                                                className="grilla-bloqueo rayado"
                                                style={lugarDe({ inicio, fin })}
                                            >
                                                {bloqueo.motivo ?? 'Bloqueado'}
                                            </p>
                                        )
                                    );
                                })}
                                {dia.citas.map((cita) => {
                                    const paso =
                                        dia.fecha < ahora.fecha ||
                                        (dia.fecha === ahora.fecha &&
                                            cita.fin <= ahora.minuto);

                                    return (
                                        <Link
                                            key={cita.id}
                                            href={agenda({
                                                query: {
                                                    dia: dia.fecha,
                                                    cita: cita.id,
                                                },
                                            })}
                                            aria-label={`${hora(cita.inicio)}, ${cita.paciente}, ${cita.servicio}, ${estadoDe(cita, paso).toLowerCase()}`}
                                            title={`${hora(cita.inicio)} ${cita.paciente}, ${cita.servicio}`}
                                            className="grilla-cita"
                                            data-aspecto={aspecto(
                                                cita,
                                                paso,
                                                cita.id === sigue,
                                            )}
                                            data-corta={
                                                cita.fin - cita.inicio <=
                                                    MEDIA_HORA || undefined
                                            }
                                            style={lugarDe(cita)}
                                        >
                                            <span>
                                                <b
                                                    className={cn(
                                                        cita.estado ===
                                                            'no_asistio' &&
                                                            'line-through',
                                                    )}
                                                >
                                                    {cortos.get(cita.paciente)}
                                                </b>
                                                <span>{hora(cita.inicio)}</span>
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
