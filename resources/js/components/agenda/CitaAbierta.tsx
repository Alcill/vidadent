import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import ElegirHora from '@/components/agenda/ElegirHora';
import EstadoCita from '@/components/agenda/EstadoCita';
import Boton, { clasesBoton } from '@/components/Boton';
import type {
    Ahora,
    Avisar,
    CitaAbierta as Datos,
    CitaConDia,
} from '@/lib/agenda';
import { diaCorto, hora, telefonoLegible } from '@/lib/agenda';
import { diaLargo, mayuscula } from '@/lib/citas';
import { duracion } from '@/lib/horas';
import { marcarCita } from '@/lib/marcar';
import { cn } from '@/lib/utils';
import { cancelar, horas, mover } from '@/routes/agenda/citas';

type Props = {
    basica: CitaConDia;
    cita: Datos | null;
    avisar: Avisar | null;
    ahora: Ahora;
};

function AvisoAlPaciente({ avisar }: { avisar: Avisar }) {
    const cambio =
        avisar.cambio === 'movida' ? 'Movimos la cita.' : 'Cancelamos la cita.';

    return (
        <div role="status" className="mb-6 rounded-control bg-fondo px-4 py-4">
            <p className="font-semibold">{cambio}</p>
            <p className="mt-1">
                {avisar.correo
                    ? 'Le avisamos al paciente por correo.'
                    : avisar.tieneCorreo
                      ? 'El correo al paciente no salió. Avísale por WhatsApp.'
                      : 'No tenemos un correo comprobado del paciente. Avísale por WhatsApp.'}
            </p>
            {!avisar.correo && (
                <a
                    href={avisar.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className={clasesBoton('principal', 'mt-3')}
                >
                    Avisar por WhatsApp
                </a>
            )}
        </div>
    );
}

function Mover({
    cita,
    ahora,
    onVolver,
}: {
    cita: Datos;
    ahora: Ahora;
    onVolver: () => void;
}) {
    const [elegido, setElegido] = useState({ dia: cita.dia, hora: '' });
    const [version, setVersion] = useState(0);
    const [error, setError] = useState<string>();
    const [procesando, setProcesando] = useState(false);

    return (
        <form
            noValidate
            className="flex grow flex-col"
            onSubmit={(e) => {
                e.preventDefault();

                if (elegido.hora === '') {
                    setError('Elige una hora.');

                    return;
                }

                router.put(mover.url(cita.id), elegido, {
                    preserveState: true,
                    preserveScroll: true,
                    onStart: () => setProcesando(true),
                    onFinish: () => setProcesando(false),
                    onSuccess: onVolver,
                    onError: (errores) => {
                        setError(errores.hora ?? errores.dia);
                        setElegido((antes) => ({ ...antes, hora: '' }));
                        setVersion((v) => v + 1);
                    },
                });
            }}
        >
            <p className="mb-6 text-lg break-words">
                {cita.paciente}, {cita.servicio.toLowerCase()} de{' '}
                {duracion(cita.fin - cita.inicio)}. Está el{' '}
                <strong className="font-semibold">
                    {diaLargo(cita.dia)} a las {hora(cita.inicio)}
                </strong>
                .
            </p>
            <ElegirHora
                url={(desde) => horas.url(cita.id, { query: { dia: desde } })}
                hoy={ahora.fecha}
                {...elegido}
                version={version}
                error={error}
                onElegir={(dia, otra) => {
                    setError(undefined);
                    setElegido({ dia, hora: dia === elegido.dia ? otra : '' });
                }}
            />
            <div className="sticky bottom-0 -mx-5 mt-auto flex gap-3 bg-blanco px-5 py-3 sm:-mx-8 sm:px-8">
                <Boton
                    type="button"
                    variante="secundario"
                    onClick={onVolver}
                    className="min-h-14"
                >
                    Volver
                </Boton>
                <Boton
                    procesando={procesando}
                    className="min-h-14 grow text-lg"
                >
                    {elegido.hora
                        ? `Mover a ${diaCorto(elegido.dia)}, ${elegido.hora}`
                        : 'Mover cita'}
                </Boton>
            </div>
        </form>
    );
}

function Cancelar({ id, onVolver }: { id: number; onVolver: () => void }) {
    const pregunta = useRef<HTMLParagraphElement>(null);
    const [procesando, setProcesando] = useState(false);

    useEffect(() => {
        pregunta.current?.focus();
    }, []);

    return (
        <div className="rounded-control border-2 border-tinta px-4 py-4">
            <p
                ref={pregunta}
                tabIndex={-1}
                className="text-lg font-semibold outline-none"
            >
                ¿Cancelar esta cita? La hora queda libre.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
                <Boton
                    type="button"
                    variante="secundario"
                    procesando={procesando}
                    onClick={() =>
                        router.post(
                            cancelar.url(id),
                            {},
                            {
                                preserveState: true,
                                preserveScroll: true,
                                onStart: () => setProcesando(true),
                                onFinish: () => setProcesando(false),
                                onSuccess: onVolver,
                            },
                        )
                    }
                >
                    Sí, cancelar
                </Boton>
                <Boton type="button" variante="secundario" onClick={onVolver}>
                    Conservar la cita
                </Boton>
            </div>
        </div>
    );
}

export default function CitaAbierta({ basica, cita, avisar, ahora }: Props) {
    const { errors } = usePage().props;
    const [paso, setPaso] = useState<'ver' | 'mover' | 'cancelar'>('ver');
    const { paciente, servicio, dia, inicio, fin, estado } = cita ?? basica;
    const volver = () => setPaso('ver');
    const error = errors.cancelar ?? errors.marcar;

    if (cita && paso === 'mover') {
        return <Mover cita={cita} ahora={ahora} onVolver={volver} />;
    }

    return (
        <div className="pt-2">
            {avisar && <AvisoAlPaciente avisar={avisar} />}
            {error && (
                <p role="alert" className="mb-4 font-medium text-error">
                    {error}
                </p>
            )}
            <p className="text-lg">
                {mayuscula(diaLargo(dia))}, hasta {hora(fin)}
            </p>
            <p className="mt-1 font-titular text-[6rem] leading-[0.9] tracking-[-0.04em] tabular-nums sm:text-[7.5rem]">
                {hora(inicio)}
            </p>
            <p className="mt-4 font-titular text-3xl leading-[1.05] tracking-[-0.02em] break-words">
                {paciente}
            </p>
            <p className="mt-2 text-lg break-words">
                {servicio}, {duracion(fin - inicio)}
            </p>
            <p className="mt-1 text-lg font-semibold">
                <EstadoCita estado={estado} />
            </p>

            {cita && (
                <>
                    <p className="mt-1 text-tinta-suave">
                        La reservó {cita.reservadaPor.toLowerCase()}.
                    </p>
                    {cita.sePuedeMarcar && (
                        <div
                            role="group"
                            aria-label="Asistencia"
                            className="mt-6 grid grid-cols-2 gap-3"
                        >
                            {(['atendida', 'no_asistio'] as const).map(
                                (opcion) => (
                                    <button
                                        key={opcion}
                                        type="button"
                                        aria-pressed={estado === opcion}
                                        onClick={() =>
                                            estado !== opcion &&
                                            marcarCita(cita.id, opcion)
                                        }
                                        className={cn(
                                            clasesBoton('secundario'),
                                            'min-h-14 text-lg aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-blanco',
                                        )}
                                    >
                                        <EstadoCita estado={opcion} />
                                    </button>
                                ),
                            )}
                        </div>
                    )}
                    {cita.sePuedeCambiar &&
                        (paso === 'cancelar' ? (
                            <div className="mt-6">
                                <Cancelar id={cita.id} onVolver={volver} />
                            </div>
                        ) : (
                            <div className="mt-6 grid grid-cols-2 gap-3">
                                <Boton
                                    type="button"
                                    variante={
                                        avisar && !avisar.correo
                                            ? 'secundario'
                                            : 'principal'
                                    }
                                    onClick={() => setPaso('mover')}
                                    className="min-h-14 text-lg"
                                >
                                    Mover
                                </Boton>
                                <Boton
                                    type="button"
                                    variante="secundario"
                                    onClick={() => setPaso('cancelar')}
                                    className="min-h-14 text-lg"
                                >
                                    Cancelar cita
                                </Boton>
                            </div>
                        ))}
                    <div className="mt-8 border-t border-linea pt-5">
                        <p className="text-lg font-semibold tabular-nums">
                            {telefonoLegible(cita.telefono)}
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                            <a
                                href={cita.whatsapp}
                                target="_blank"
                                rel="noreferrer"
                                className={clasesBoton('secundario')}
                            >
                                WhatsApp
                            </a>
                            <a
                                href={`tel:${cita.telefono}`}
                                className={clasesBoton('secundario')}
                            >
                                Llamar
                            </a>
                        </div>
                    </div>
                    <div className="mt-8 border-t border-linea pt-5 [&:not(:has(li))]:hidden">
                        <h3 className="font-semibold">Historial</h3>
                        <ol className="mt-1">
                            {cita.historial.map(({ id, frase, cuando }) => (
                                <li key={id} className="py-2">
                                    {frase}
                                    <span className="block text-[0.9375rem] text-tinta-suave tabular-nums">
                                        {cuando}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </>
            )}
        </div>
    );
}
