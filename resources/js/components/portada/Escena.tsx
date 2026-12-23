import { Link, usePage } from '@inertiajs/react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import contacto from '@/../images/contacto.webp';
import fondoMovil from '@/../images/fondo-movil.webp';
import fondo from '@/../images/fondo.webp';
import mapa from '@/../images/muela-profundidad.webp';
import sombra from '@/../images/sombra.webp';
import { BotonEnlace } from '@/components/Boton';
import Muela from '@/components/Muela';
import { animarEscena, medirPalabra, seguirEntrada } from '@/lib/escena';
import { useMovimientoReducido } from '@/lib/movimiento';
import { inicio, login, reservar } from '@/routes';

export type Resumen = { dias: string; horas: string }[];

export default function Escena({ resumen }: { resumen: Resumen }) {
    const { usuario } = usePage().props;
    const quieto = useMovimientoReducido();
    const seccion = useRef<HTMLElement>(null);
    const escenario = useRef<HTMLDivElement>(null);
    const capaFondo = useRef<HTMLDivElement>(null);
    const palabra = useRef<HTMLHeadingElement>(null);
    const capaSombra = useRef<HTMLDivElement>(null);
    const capaContacto = useRef<HTMLImageElement>(null);
    const muela = useRef<HTMLDivElement>(null);
    const foto = useRef<HTMLImageElement>(null);
    const lienzo = useRef<HTMLCanvasElement>(null);
    const accion = useRef<HTMLDivElement>(null);
    const horario = useRef<HTMLDivElement>(null);
    const frase = useRef<HTMLDivElement>(null);
    const ingresar = useRef<HTMLAnchorElement>(null);

    useLayoutEffect(() => {
        const ajustar = () => {
            const ancho = palabra.current ? medirPalabra(palabra.current) : 0;

            if (ancho > 0) {
                escenario.current?.style.setProperty(
                    '--ancho-palabra',
                    ancho.toFixed(4),
                );
            }
        };

        ajustar();

        void document.fonts.ready.then(ajustar);

        return escenario.current ? seguirEntrada(escenario.current) : undefined;
    }, []);

    useEffect(() => {
        if (
            quieto ||
            !seccion.current ||
            !escenario.current ||
            !capaFondo.current ||
            !palabra.current ||
            !capaSombra.current ||
            !capaContacto.current ||
            !muela.current ||
            !foto.current ||
            !lienzo.current ||
            !accion.current ||
            !horario.current ||
            !frase.current ||
            !ingresar.current
        ) {
            return;
        }

        return animarEscena(
            {
                seccion: seccion.current,
                escenario: escenario.current,
                fondo: capaFondo.current,
                palabra: palabra.current,
                sombra: capaSombra.current,
                contacto: capaContacto.current,
                muela: muela.current,
                foto: foto.current,
                lienzo: lienzo.current,
                apoyos: [accion.current, horario.current],
                frase: frase.current,
                ingresar: ingresar.current,
            },
            mapa,
        );
    }, [quieto]);

    return (
        <section ref={seccion} aria-label="Vidadent" className="portada">
            <div ref={escenario} className="escenario">
                <div className="escena">
                    <div ref={capaFondo} className="escena-fondo">
                        <picture>
                            <source
                                media="(max-width: 47.99rem)"
                                srcSet={fondoMovil}
                            />
                            <img
                                src={fondo}
                                alt=""
                                className="size-full object-cover"
                            />
                        </picture>
                    </div>
                    <div aria-hidden className="escena-borde" />
                    <h1 ref={palabra} className="palabra escena-palabra">
                        Vidadent
                    </h1>
                    <div ref={capaSombra} className="escena-objeto">
                        <img
                            src={sombra}
                            alt=""
                            className="escena-sombra entra-sombra"
                        />
                        <img
                            ref={capaContacto}
                            src={contacto}
                            alt=""
                            className="escena-sombra entra-sombra"
                        />
                    </div>
                    <div ref={muela} className="escena-objeto">
                        <div className="entra-muela size-full">
                            <Muela
                                ref={foto}
                                alt="Muela de porcelana"
                                fetchPriority="high"
                                decoding="sync"
                                crossOrigin="anonymous"
                                className="muela-foto absolute inset-0 size-full"
                            />
                            <canvas
                                ref={lienzo}
                                aria-hidden
                                className="absolute inset-0 size-full"
                            />
                        </div>
                    </div>
                    <div
                        ref={accion}
                        className="absolute inset-x-0 bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] flex justify-center lg:bottom-[6cqh]"
                    >
                        <div className="entra-apoyo">
                            <BotonEnlace
                                href={reservar()}
                                className="min-h-14 px-7 text-lg"
                            >
                                Agendar una cita
                            </BotonEnlace>
                        </div>
                    </div>
                    <div
                        ref={horario}
                        className="absolute inset-x-5 bottom-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-sm tabular-nums md:text-base lg:inset-x-auto lg:right-8 lg:bottom-[6cqh] lg:text-right"
                    >
                        <div className="entra-apoyo">
                            {resumen.map(({ dias, horas }) => (
                                <p key={dias}>
                                    <span className="font-semibold">
                                        {dias}
                                    </span>
                                    , {horas}
                                </p>
                            ))}
                        </div>
                    </div>
                </div>
                <div ref={frase} className="escena-frase">
                    <p className="font-titular text-[clamp(2.25rem,9.5cqw,3rem)] leading-[1.02] tracking-[-0.02em] text-balance md:text-[clamp(2.75rem,5.4cqw,6rem)]">
                        Elige el día y la hora de tu cita
                    </p>
                    <p className="mt-3 text-tinta-suave md:mt-6 md:text-xl">
                        Reservas en unos minutos, con o sin cuenta.
                    </p>
                    <div className="mt-5 md:mt-9">
                        <BotonEnlace
                            href={reservar()}
                            className="min-h-16 w-full px-9 text-xl md:w-auto"
                        >
                            Agendar una cita
                        </BotonEnlace>
                    </div>
                </div>
                <Link
                    ref={ingresar}
                    href={usuario ? inicio() : login()}
                    className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 inline-flex min-h-11 items-center rounded-control bg-fondo px-3 font-semibold underline-offset-4 hover:underline md:top-5 md:right-5"
                >
                    {usuario ? 'Mi cuenta' : 'Ingresar'}
                </Link>
            </div>
        </section>
    );
}
