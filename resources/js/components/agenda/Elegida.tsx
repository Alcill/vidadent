import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Boton, { BotonEnlace, BotonWhatsapp } from '@/components/Boton';
import type { Ahora, Avisar, CitaAbierta } from '@/lib/agenda';
import { estados, hora, nombreDelDia } from '@/lib/agenda';
import { duracion, mayuscula, telefonoLegible } from '@/lib/citas';
import { marcarCita } from '@/lib/marcar';
import { cancelar, elegir } from '@/routes/agenda/citas';

type Props = { cita: CitaAbierta; avisar: Avisar | null; ahora: Ahora };

const boton =
    'min-h-15 lg:min-h-[clamp(3.5rem,8dvh,4.5rem)] lg:text-[1.375rem]';

function cuando(cita: CitaAbierta, sigue: boolean, ahora: Ahora): string {
    if (cita.dia !== ahora.fecha) {
        return mayuscula(nombreDelDia(cita.dia, ahora.fecha));
    }

    if (cita.fin <= ahora.minuto) {
        return 'Ya pasó';
    }

    if (cita.estado !== 'reservada') {
        return 'Hoy';
    }

    return cita.inicio <= ahora.minuto
        ? 'Ahora'
        : sigue
          ? 'Sigue'
          : 'Más tarde';
}

function Cancelar({ id, onVolver }: { id: number; onVolver: () => void }) {
    const pregunta = useRef<HTMLParagraphElement>(null);
    const [procesando, setProcesando] = useState(false);

    useEffect(() => {
        pregunta.current?.focus();
    }, []);

    return (
        <div>
            <p
                ref={pregunta}
                tabIndex={-1}
                className="mb-3 text-2xl font-medium"
            >
                ¿Cancelar esta cita?
            </p>
            <div className="grid grid-cols-2 gap-3">
                <Boton
                    type="button"
                    variante="blanco"
                    procesando={procesando}
                    className={boton}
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
                <Boton
                    type="button"
                    variante="velo"
                    className={boton}
                    onClick={onVolver}
                >
                    No
                </Boton>
            </div>
        </div>
    );
}

function Aviso({ avisar }: { avisar: Avisar }) {
    return (
        <p role="status" className="text-lg font-medium lg:text-xl">
            {avisar.cambio === 'movida' ? 'Cita movida.' : 'Cita cancelada.'}{' '}
            {avisar.correo
                ? 'Le avisamos por correo.'
                : avisar.tieneCorreo
                  ? 'El correo no salió, avísale por WhatsApp.'
                  : 'Avísale por WhatsApp.'}
        </p>
    );
}

export default function Elegida({
    cita,
    sigue,
    porResolver,
    avisar,
    ahora,
}: Props & { sigue: boolean; porResolver: boolean }) {
    const { errors } = usePage().props;
    const [paso, setPaso] = useState<'ver' | 'cancelar' | 'corregir'>('ver');
    const volver = () => setPaso('ver');
    const error = errors.cancelar ?? errors.marcar;
    const marcada = cita.estado === 'atendida' || cita.estado === 'no_asistio';
    const avisoPendiente = avisar && !avisar.correo;

    return (
        <section aria-label="Cita elegida" className="flex flex-col">
            <p className="text-lg text-suave lg:text-[1.3125rem]">
                {cuando(cita, sigue, ahora)}
            </p>
            <p className="cifra hora-actual my-3 -ml-[0.04em] lg:my-[min(1.5rem,2.4dvh)]">
                {hora(cita.inicio)}
            </p>
            <h2
                aria-live="polite"
                className="text-[2.375rem] leading-[1.05] font-medium tracking-[-0.035em] break-words lg:text-[min(3.625rem,4vw)]"
            >
                {cita.paciente}
            </h2>
            <p className="mt-1 text-xl text-suave lg:mt-2 lg:text-[1.75rem]">
                {cita.servicio}
            </p>
            {porResolver && (
                <p className="mt-2 text-lg font-semibold text-alerta lg:text-xl">
                    Quedó en una hora cerrada
                </p>
            )}
            <div className="mt-5 grid gap-3 lg:mt-[min(2rem,3.4dvh)] lg:max-w-[33.75rem]">
                {avisar && <Aviso avisar={avisar} />}
                {error && (
                    <p role="alert" className="text-lg text-error">
                        {error}
                    </p>
                )}
                {(marcada && paso !== 'corregir') ||
                (cita.estado === 'cancelada' && !avisar) ? (
                    <div className="flex min-h-15 items-center justify-between gap-4">
                        <p className="text-2xl font-medium">
                            {estados[cita.estado]}
                        </p>
                        {cita.sePuedeMarcar && (
                            <Boton
                                type="button"
                                variante="velo"
                                onClick={() => setPaso('corregir')}
                            >
                                Corregir
                            </Boton>
                        )}
                    </div>
                ) : (
                    cita.sePuedeMarcar && (
                        <div
                            role="group"
                            aria-label="Asistencia"
                            className="grid grid-cols-2 gap-3"
                        >
                            {(['atendida', 'no_asistio'] as const).map(
                                (estado) => (
                                    <Boton
                                        key={estado}
                                        type="button"
                                        variante={
                                            estado === 'atendida'
                                                ? 'blanco'
                                                : 'velo'
                                        }
                                        className={boton}
                                        onClick={() => {
                                            volver();

                                            if (cita.estado !== estado) {
                                                marcarCita(cita.id, estado);
                                            }
                                        }}
                                    >
                                        {estados[estado]}
                                    </Boton>
                                ),
                            )}
                        </div>
                    )
                )}
                {paso === 'cancelar' && cita.sePuedeCambiar ? (
                    <Cancelar id={cita.id} onVolver={volver} />
                ) : (
                    <>
                        <BotonWhatsapp
                            href={
                                avisoPendiente ? avisar.whatsapp : cita.whatsapp
                            }
                            variante={avisoPendiente ? 'azul' : 'velo'}
                            className={boton}
                        />
                        {cita.sePuedeCambiar && (
                            <BotonEnlace
                                href={elegir(cita.id)}
                                variante="velo"
                                className={boton}
                            >
                                Mover
                            </BotonEnlace>
                        )}
                        <Mas
                            cita={cita}
                            onCancelar={() => setPaso('cancelar')}
                        />
                    </>
                )}
            </div>
        </section>
    );
}

function Mas({
    cita,
    onCancelar,
}: {
    cita: CitaAbierta;
    onCancelar: () => void;
}) {
    const [abierto, setAbierto] = useState(false);

    return (
        <>
            <div className="flex flex-wrap justify-center gap-x-8">
                {cita.sePuedeCambiar && (
                    <button
                        type="button"
                        className="enlace"
                        onClick={onCancelar}
                    >
                        Cancelar
                    </button>
                )}
                <button
                    type="button"
                    className="enlace"
                    aria-expanded={abierto}
                    onClick={() => setAbierto(!abierto)}
                >
                    {abierto ? 'Menos' : 'Más'}
                </button>
            </div>
            {abierto && (
                <div className="grid gap-3 border-t border-linea pt-2">
                    <p className="tabular-nums">
                        <a
                            href={`tel:${cita.telefono}`}
                            className="enlace text-2xl font-medium"
                        >
                            {telefonoLegible(cita.telefono)}
                        </a>
                        <span className="block text-suave">
                            {duracion(cita.fin - cita.inicio)}, hasta las{' '}
                            {hora(cita.fin)}. La agendó{' '}
                            {cita.reservadaPor.toLowerCase()}.
                        </span>
                    </p>
                    {cita.historial.length > 0 && (
                        <ol aria-label="Historial" className="grid gap-3">
                            {cita.historial.map(({ id, frase, cuando }) => (
                                <li key={id}>
                                    {frase}
                                    <span className="block text-suave tabular-nums">
                                        {cuando}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    )}
                </div>
            )}
        </>
    );
}
