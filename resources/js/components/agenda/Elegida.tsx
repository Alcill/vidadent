import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Boton, { BotonEnlace, BotonWhatsapp } from '@/components/Boton';
import type { Ahora, Avisar, CitaAbierta } from '@/lib/agenda';
import { estados, hora, nombreDelDia } from '@/lib/agenda';
import { duracion, mayuscula, telefonoLegible } from '@/lib/citas';
import { marcarCita } from '@/lib/marcar';
import { cancelar, elegir } from '@/routes/agenda/citas';

type Props = {
    cita: CitaAbierta;
    avisar: Avisar | null;
    ahora: Ahora;
    sigue: boolean;
    porResolver: boolean;
};

const MARCAS = ['atendida', 'no_asistio'] as const;
const LARGO = 34;
const MUY_LARGO = 54;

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
        <>
            <p ref={pregunta} tabIndex={-1} className="elegida-aviso">
                ¿Cancelar esta cita?
            </p>
            <div className="elegida-botones">
                <Boton
                    type="button"
                    variante="blanco"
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
                <Boton type="button" variante="velo" onClick={onVolver}>
                    No
                </Boton>
            </div>
        </>
    );
}

function textoDelAviso({ cambio, correo, tieneCorreo }: Avisar): string {
    const queda = correo
        ? 'Le avisamos por correo.'
        : tieneCorreo
          ? 'El correo no salió, avísale por WhatsApp.'
          : 'Avísale por WhatsApp.';

    return `${cambio === 'movida' ? 'Cita movida.' : 'Cita cancelada.'} ${queda}`;
}

function Detalle({ cita }: { cita: CitaAbierta }) {
    return (
        <div className="elegida-detalle">
            <div>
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
                    <ol
                        aria-label="Historial"
                        className="mt-3 grid gap-2 border-t border-linea pt-3"
                    >
                        {cita.historial.map(({ id, frase, cuando }) => (
                            <li key={id}>
                                {frase}{' '}
                                <span className="text-suave tabular-nums">
                                    {cuando}
                                </span>
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </div>
    );
}

export default function Elegida({
    cita,
    sigue,
    porResolver,
    avisar,
    ahora,
}: Props) {
    const { errors } = usePage().props;
    const [paso, setPaso] = useState<'ver' | 'cancelar' | 'corregir'>('ver');
    const [abierto, setAbierto] = useState(false);
    const volver = () => setPaso('ver');
    const error = errors.cancelar ?? errors.marcar;
    const marcada = cita.estado === 'atendida' || cita.estado === 'no_asistio';
    const cerrada =
        (marcada && paso !== 'corregir') ||
        (cita.estado === 'cancelada' && !avisar);
    const avisoPendiente = avisar && !avisar.correo;

    return (
        <section
            aria-label="Cita elegida"
            className="elegida"
            data-abierta={abierto || undefined}
        >
            <p className="elegida-cuando">{cuando(cita, sigue, ahora)}</p>
            <p className="cifra elegida-hora">{hora(cita.inicio)}</p>
            <h2
                aria-live="polite"
                className="elegida-nombre"
                data-largo={
                    cita.paciente.length > MUY_LARGO
                        ? 'mucho'
                        : cita.paciente.length > LARGO
                          ? 'si'
                          : undefined
                }
            >
                {cita.paciente}
            </h2>
            <p className="elegida-servicio">
                {cita.servicio}
                <button
                    type="button"
                    className="enlace"
                    aria-expanded={abierto}
                    onClick={() => setAbierto(!abierto)}
                >
                    {abierto ? 'Menos' : 'Más'}
                </button>
            </p>
            {porResolver && (
                <p className="font-semibold text-alerta">
                    Quedó en una hora cerrada
                </p>
            )}
            {abierto && <Detalle cita={cita} />}
            <div className="elegida-pie">
                {avisar && (
                    <p role="status" className="elegida-aviso">
                        {textoDelAviso(avisar)}
                    </p>
                )}
                {error && (
                    <p role="alert" className="elegida-aviso text-error">
                        {error}
                    </p>
                )}
                {paso === 'cancelar' && cita.sePuedeCambiar ? (
                    <Cancelar id={cita.id} onVolver={volver} />
                ) : (
                    <div className="elegida-botones">
                        {cerrada ? (
                            <div className="elegida-estado">
                                <p>{estados[cita.estado]}</p>
                                {cita.sePuedeMarcar && (
                                    <button
                                        type="button"
                                        className="enlace"
                                        onClick={() => setPaso('corregir')}
                                    >
                                        Corregir
                                    </button>
                                )}
                            </div>
                        ) : (
                            cita.sePuedeMarcar && (
                                <div
                                    role="group"
                                    aria-label="Asistencia"
                                    className="contents"
                                >
                                    {MARCAS.map((estado) => (
                                        <Boton
                                            key={estado}
                                            type="button"
                                            variante={
                                                estado === 'atendida'
                                                    ? 'blanco'
                                                    : 'velo'
                                            }
                                            onClick={() => {
                                                volver();

                                                if (cita.estado !== estado) {
                                                    marcarCita(cita.id, estado);
                                                }
                                            }}
                                        >
                                            {estados[estado]}
                                        </Boton>
                                    ))}
                                </div>
                            )
                        )}
                        {cita.sePuedeCambiar && (
                            <>
                                <BotonEnlace
                                    href={elegir(cita.id)}
                                    variante="velo"
                                >
                                    Mover
                                </BotonEnlace>
                                <Boton
                                    type="button"
                                    variante="velo"
                                    onClick={() => setPaso('cancelar')}
                                >
                                    Cancelar
                                </Boton>
                            </>
                        )}
                        <BotonWhatsapp
                            href={
                                avisoPendiente ? avisar.whatsapp : cita.whatsapp
                            }
                            variante={avisoPendiente ? 'azul' : 'velo'}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}
