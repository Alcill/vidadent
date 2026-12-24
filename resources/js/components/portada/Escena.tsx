import { Link, usePage } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import mapa from '@/../images/muela-profundidad.webp';
import { BotonEnlace } from '@/components/Boton';
import Muela from '@/components/Muela';
import { animarEscena, seguirEntrada } from '@/lib/escena';
import { cn } from '@/lib/utils';
import { inicio, login, reservar } from '@/routes';
import type { Imagen } from '@/types/global';

type Props = { piezas: Imagen[]; quieto: boolean };

export default function Escena({ piezas, quieto }: Props) {
    const { usuario } = usePage().props;
    const conLogo = piezas.length > 0;
    const escena = useRef<HTMLElement>(null);
    const fija = useRef<HTMLDivElement>(null);
    const luz = useRef<HTMLDivElement>(null);
    const palabra = useRef<HTMLHeadingElement>(null);
    const muela = useRef<HTMLDivElement>(null);
    const sombra = useRef<HTMLDivElement>(null);
    const foto = useRef<HTMLImageElement>(null);
    const lienzo = useRef<HTMLCanvasElement>(null);

    useLayoutEffect(
        () => (escena.current ? seguirEntrada(escena.current) : undefined),
        [],
    );

    useEffect(() => {
        if (
            quieto ||
            !escena.current ||
            !luz.current ||
            !palabra.current ||
            !muela.current ||
            !sombra.current ||
            !foto.current ||
            !lienzo.current
        ) {
            return;
        }

        return animarEscena(
            {
                escena: escena.current,
                fija: fija.current,
                piezas: [
                    ...(fija.current?.querySelectorAll<HTMLElement>(
                        '.logo-pieza',
                    ) ?? []),
                ],
                luz: luz.current,
                palabra: palabra.current,
                muela: muela.current,
                sombra: sombra.current,
                foto: foto.current,
                lienzo: lienzo.current,
            },
            mapa,
        );
    }, [quieto, conLogo]);

    const dibujo = (
        <>
            <div ref={luz} aria-hidden className="escena-luz" />
            <h1 ref={palabra} className="palabra escena-palabra">
                Vidadent
            </h1>
            {piezas.map(({ url, ancho, alto }) => (
                <img
                    key={url}
                    src={url}
                    alt=""
                    width={ancho}
                    height={alto}
                    draggable={false}
                    className="logo-pieza"
                    style={{ '--forma': ancho / alto } as CSSProperties}
                />
            ))}
            <div ref={muela} className="escena-objeto">
                <div className="entra-muela relative size-full">
                    <div ref={sombra} aria-hidden className="escena-sombra" />
                    <Muela
                        ref={foto}
                        alt=""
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
            <div className="escena-accion">
                <BotonEnlace
                    href={reservar()}
                    className="entra-apoyo min-h-17 rounded-3xl px-10 text-2xl lg:min-h-20 lg:px-14 lg:text-[1.625rem]"
                >
                    Agendar cita
                </BotonEnlace>
            </div>
            <Link
                href={usuario ? inicio() : login()}
                className="pildora absolute top-[max(1rem,env(safe-area-inset-top))] right-4 text-lg lg:top-6 lg:right-6 lg:min-h-13 lg:px-6"
            >
                {usuario && usuario.rol !== 'paciente' ? 'Inicio' : 'Mis citas'}
            </Link>
        </>
    );

    return (
        <section
            ref={escena}
            aria-label="Vidadent"
            className={cn('escena', conLogo && 'escena-larga')}
        >
            {conLogo ? (
                <div ref={fija} className="escena-fija">
                    {dibujo}
                </div>
            ) : (
                dibujo
            )}
        </section>
    );
}
