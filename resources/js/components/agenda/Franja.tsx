import { Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Ahora, CitaDelDia, Dia, Tramo } from '@/lib/agenda';
import { estadoDe, hora, horasLibres, partesDe } from '@/lib/agenda';
import { escalaDe } from '@/lib/escala';
import { dePila } from '@/lib/nombres';
import { agenda } from '@/routes';
import { agendar } from '@/routes/agenda';

type Props = { dia: Dia; ahora: Ahora; elegida: number | undefined };

const CORTA = 30;

function aspecto(cita: CitaDelDia, paso: boolean, elegida: boolean): string {
    if (elegida) {
        return 'elegida';
    }

    return paso || cita.estado !== 'reservada' ? 'pasada' : 'viene';
}

export default function Franja({ dia, ahora, elegida }: Props) {
    const escala = escalaDe([dia]);
    const esHoy = dia.fecha === ahora.fecha;

    if (!escala) {
        return (
            <section aria-label="El día, cerrado" className="franja">
                <div className="franja-fondo rayado" />
            </section>
        );
    }

    const { rango, horas, lugar } = escala;
    const lugarDe = (tramo: Tramo) => {
        const { desde, largo } = lugar(tramo);

        return {
            '--desde': `${desde}%`,
            '--largo': `${largo}%`,
        } as CSSProperties;
    };
    const paso = (fin: number) =>
        dia.fecha < ahora.fecha || (esHoy && fin <= ahora.minuto);
    const libres =
        dia.fecha < ahora.fecha
            ? []
            : horasLibres(dia, esHoy ? ahora.minuto : 0);

    return (
        <section aria-label="El día" className="franja">
            <div className="franja-fondo" />
            <ul>
                {partesDe(dia, rango).map((parte) => {
                    const estilo = lugarDe(parte);

                    if (parte.tipo === 'cita') {
                        const { cita } = parte;
                        const texto = `${hora(cita.inicio)}, ${cita.paciente}, ${estadoDe(cita, paso(cita.fin)).toLowerCase()}`;

                        return (
                            <li key={`cita-${cita.id}`} style={estilo}>
                                <Link
                                    href={agenda({
                                        query: {
                                            dia: dia.fecha,
                                            cita: cita.id,
                                        },
                                    })}
                                    preserveState
                                    preserveScroll
                                    aria-label={texto}
                                    aria-current={
                                        cita.id === elegida ? 'true' : undefined
                                    }
                                    title={texto}
                                    className="franja-cita"
                                    data-aspecto={aspecto(
                                        cita,
                                        paso(cita.fin),
                                        cita.id === elegida,
                                    )}
                                    data-corta={
                                        cita.fin - cita.inicio <= CORTA ||
                                        undefined
                                    }
                                    data-falta={
                                        (cita.estado === 'reservada' &&
                                            paso(cita.fin)) ||
                                        cita.porResolver ||
                                        undefined
                                    }
                                >
                                    <span className="si-cabe">
                                        <span>{dePila(cita.paciente)}</span>
                                    </span>
                                </Link>
                            </li>
                        );
                    }

                    if (parte.tipo === 'bloqueo') {
                        const motivo = parte.motivo ?? 'Bloqueado';

                        return (
                            <li
                                key={`bloqueo-${parte.inicio}`}
                                style={estilo}
                                title={motivo}
                                className="franja-bloqueo rayado"
                            >
                                <span className="sr-only">
                                    {hora(parte.inicio)} a {hora(parte.fin)},{' '}
                                    {motivo}
                                </span>
                                <span aria-hidden className="si-cabe">
                                    <span>{motivo}</span>
                                </span>
                            </li>
                        );
                    }

                    return (
                        parte.tipo === 'libre' &&
                        libres.includes(parte.inicio) && (
                            <li key={`libre-${parte.inicio}`} style={estilo}>
                                <Link
                                    href={agendar({
                                        query: {
                                            dia: dia.fecha,
                                            hora: hora(parte.inicio),
                                        },
                                    })}
                                    aria-label={`Agendar a las ${hora(parte.inicio)}`}
                                    title={hora(parte.inicio)}
                                    className="franja-libre"
                                >
                                    <Plus className="size-5" aria-hidden />
                                </Link>
                            </li>
                        )
                    );
                })}
            </ul>
            <div aria-hidden>
                {horas.map((minuto) => (
                    <span
                        key={minuto}
                        className="franja-hora"
                        style={lugarDe({ inicio: minuto, fin: minuto })}
                    >
                        {hora(minuto)}
                    </span>
                ))}
                {esHoy &&
                    ahora.minuto >= rango.inicio &&
                    ahora.minuto <= rango.fin && (
                        <span
                            className="franja-ahora"
                            style={lugarDe({
                                inicio: ahora.minuto,
                                fin: ahora.minuto,
                            })}
                        />
                    )}
            </div>
        </section>
    );
}
