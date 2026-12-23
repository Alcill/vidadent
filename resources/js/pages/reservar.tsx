import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Avisos from '@/components/Avisos';
import { BotonEnlace } from '@/components/Boton';
import DatosContacto from '@/components/DatosContacto';
import ListaServicios from '@/components/ListaServicios';
import PanelCita, { BarraCita } from '@/components/reserva/PanelCita';
import PasoCodigo from '@/components/reserva/PasoCodigo';
import PasoConfirmar from '@/components/reserva/PasoConfirmar';
import type { Persona } from '@/components/reserva/PasoConfirmar';
import PasoDatos from '@/components/reserva/PasoDatos';
import type { Datos } from '@/components/reserva/PasoDatos';
import PasoDia from '@/components/reserva/PasoDia';
import type { Calendario } from '@/components/reserva/PasoDia';
import PasoHora from '@/components/reserva/PasoHora';
import { diaLargo, mayuscula, urlReserva } from '@/lib/citas';
import type { Contacto, Eleccion, Servicio } from '@/lib/citas';
import { login, miCuenta, misCitas, portada } from '@/routes';

type Paso = 'servicio' | 'dia' | 'hora' | 'datos' | 'codigo' | 'confirmar';

type Props = {
    paso: Paso | 'cerrado' | 'tope';
    conCuenta: boolean;
    conGoogle: boolean;
    servicios: Servicio[];
    eleccion: Eleccion;
    contacto: Contacto;
    avisoPaso?: string | null;
    sugerido?: string | null;
    calendario?: Calendario;
    horas?: string[];
    datos?: Datos | null;
    correo?: string;
    espera?: number;
    persona?: Persona;
};

const orden: Paso[] = [
    'servicio',
    'dia',
    'hora',
    'datos',
    'codigo',
    'confirmar',
];

const titulos: Record<Props['paso'], string> = {
    servicio: '¿Qué necesitas?',
    dia: 'Elige el día',
    hora: 'Elige la hora',
    datos: 'Tus datos',
    codigo: 'Escribe el código',
    confirmar: 'Confirma tu cita',
    cerrado: 'Todavía no se puede reservar aquí',
    tope: 'Ya tienes el máximo de citas',
};

function anterior(paso: Paso, { servicio, dia, hora }: Eleccion): string {
    switch (paso) {
        case 'dia':
            return urlReserva({});
        case 'hora':
            return urlReserva({ servicio, mes: dia?.slice(0, 7) });
        case 'codigo':
            return urlReserva({ servicio, dia, hora, paso: 'datos' });
        default:
            return urlReserva({ servicio, dia });
    }
}

function lugar(paso: Props['paso'], mes?: string): number {
    const [ano, numero] = (mes ?? '0-0').split('-').map(Number);

    return orden.indexOf(paso as Paso) * 100_000 + ano * 12 + numero;
}

export default function Reservar(props: Props) {
    const { paso, conCuenta, servicios, contacto, calendario } = props;
    const { usuario } = usePage().props;
    const [adelanto, setAdelanto] = useState<Eleccion>({});
    const aqui = lugar(paso, calendario?.mes);
    const [vista, setVista] = useState({
        paso,
        lugar: aqui,
        sentido: 0,
        otroMes: false,
    });
    const encabezado = useRef<HTMLHeadingElement>(null);
    const pasoVisto = useRef(paso);

    if (vista.lugar !== aqui) {
        setVista({
            paso,
            lugar: aqui,
            sentido: Math.sign(aqui - vista.lugar),
            otroMes: paso === vista.paso,
        });
    }

    useEffect(() => router.on('finish', () => setAdelanto({})), []);

    useEffect(() => {
        if (pasoVisto.current !== paso) {
            pasoVisto.current = paso;
            encabezado.current?.focus({ preventScroll: true });
        }
    }, [paso]);

    const eleccion = { ...props.eleccion, ...adelanto };
    const servicio = servicios.find(({ id }) => id === eleccion.servicio);
    const pasos: Paso[] = conCuenta
        ? orden.filter((uno) => uno !== 'datos' && uno !== 'codigo')
        : orden.filter((uno) => uno !== 'confirmar');
    const enPasos = paso !== 'cerrado' && paso !== 'tope';
    const numero = pasos.indexOf(paso as Paso) + 1;
    const estilo = { '--desde': `${vista.sentido * 4}rem` } as CSSProperties;

    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(22rem,34vw)]">
            <Head title={titulos[paso]} />
            <div className="flex min-w-0 flex-col">
                <header className="flex items-center justify-between px-5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-10 sm:pt-6 xl:px-16">
                    <Link
                        href={portada()}
                        className="flex min-h-11 items-center rounded-sm font-marca text-2xl font-black uppercase"
                    >
                        Vidadent
                    </Link>
                    <Link
                        href={usuario ? miCuenta() : login()}
                        className="flex min-h-11 items-center rounded-sm font-semibold underline-offset-4 hover:underline"
                    >
                        {usuario ? 'Mi cuenta' : 'Ingresar'}
                    </Link>
                </header>
                <main className="flex grow flex-col overflow-x-clip px-5 pt-6 pb-10 sm:px-10 sm:pt-10 xl:px-16">
                    <div className="mx-auto w-full max-w-5xl">
                        {enPasos && (
                            <div className="mb-2 flex min-h-11 items-center gap-4 text-tinta-suave">
                                {paso !== 'servicio' && (
                                    <Link
                                        href={anterior(paso, props.eleccion)}
                                        preserveState
                                        className="flex min-h-11 items-center rounded-sm font-semibold text-tinta underline decoration-1 underline-offset-4 hover:decoration-2"
                                    >
                                        Volver
                                    </Link>
                                )}
                                {numero > 0 && (
                                    <p className="tabular-nums">
                                        Paso {numero} de {pasos.length}
                                    </p>
                                )}
                            </div>
                        )}
                        <div key={paso} className="paso-entra" style={estilo}>
                            <h1
                                ref={encabezado}
                                tabIndex={-1}
                                className="mb-6 font-titular text-[clamp(2.25rem,6vw,4.5rem)] leading-none tracking-[-0.03em] text-balance outline-none sm:mb-9"
                            >
                                {titulos[paso]}
                            </h1>
                            <Avisos />
                            {props.avisoPaso && (
                                <p
                                    role="alert"
                                    className="mb-6 rounded-control border border-error bg-error-fondo px-4 py-3 font-medium text-error"
                                >
                                    {props.avisoPaso}
                                </p>
                            )}
                            {paso === 'servicio' && (
                                <>
                                    <ListaServicios
                                        servicios={servicios}
                                        elegido={eleccion.servicio}
                                        onElegir={(id) =>
                                            setAdelanto({ servicio: id })
                                        }
                                    />
                                    {props.sugerido && (
                                        <p className="mt-6 text-lg text-tinta-suave">
                                            Si no sabes cuál elegir, reserva una{' '}
                                            {props.sugerido.toLowerCase()}.
                                        </p>
                                    )}
                                </>
                            )}
                            {paso === 'dia' && calendario && (
                                <div
                                    key={calendario.mes}
                                    className={
                                        vista.otroMes ? 'paso-entra' : undefined
                                    }
                                    style={estilo}
                                >
                                    <PasoDia
                                        calendario={calendario}
                                        servicio={eleccion.servicio}
                                        elegido={eleccion.dia}
                                        onElegir={(dia) => setAdelanto({ dia })}
                                    />
                                </div>
                            )}
                            {paso === 'hora' && eleccion.dia && (
                                <>
                                    <p className="-mt-3 mb-8 text-xl text-tinta-suave sm:-mt-5">
                                        {mayuscula(diaLargo(eleccion.dia))}
                                    </p>
                                    <PasoHora
                                        horas={props.horas ?? []}
                                        eleccion={eleccion}
                                        onElegir={(hora) =>
                                            setAdelanto({ hora })
                                        }
                                    />
                                </>
                            )}
                            {paso === 'datos' && (
                                <PasoDatos
                                    datos={props.datos ?? null}
                                    eleccion={props.eleccion}
                                    conGoogle={props.conGoogle}
                                />
                            )}
                            {paso === 'codigo' && (
                                <PasoCodigo
                                    correo={props.correo ?? ''}
                                    espera={props.espera ?? 0}
                                    eleccion={props.eleccion}
                                />
                            )}
                            {paso === 'confirmar' &&
                                servicio &&
                                props.persona && (
                                    <PasoConfirmar
                                        servicio={servicio}
                                        eleccion={props.eleccion}
                                        persona={props.persona}
                                    />
                                )}
                            {paso === 'tope' && (
                                <>
                                    <p className="mb-8 max-w-prose text-lg">
                                        Cuando pase una, o si la cancelas,
                                        puedes reservar otra.
                                    </p>
                                    <BotonEnlace
                                        href={misCitas()}
                                        className="min-h-14 px-7 text-lg"
                                    >
                                        Ver mis citas
                                    </BotonEnlace>
                                </>
                            )}
                            {paso === 'cerrado' && (
                                <>
                                    <p className="mb-8 max-w-prose text-lg">
                                        El consultorio está preparando su
                                        agenda. Vuelve a intentarlo más tarde.
                                    </p>
                                    <DatosContacto contacto={contacto} />
                                </>
                            )}
                        </div>
                    </div>
                </main>
                {enPasos && (
                    <BarraCita
                        servicio={servicio}
                        eleccion={eleccion}
                        fija={
                            paso === 'servicio' ||
                            paso === 'dia' ||
                            paso === 'hora'
                        }
                    />
                )}
            </div>
            <PanelCita
                servicio={servicio}
                eleccion={eleccion}
                persona={props.persona?.nombre ?? props.datos?.nombre}
            />
        </div>
    );
}
