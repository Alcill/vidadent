import { crearRelieve } from '@/lib/relieve';
import type { Relieve } from '@/lib/relieve';

export type Capas = {
    seccion: HTMLElement;
    escenario: HTMLElement;
    fondo: HTMLElement;
    palabra: HTMLElement;
    sombra: HTMLElement;
    contacto: HTMLElement;
    muela: HTMLElement;
    foto: HTMLImageElement;
    lienzo: HTMLCanvasElement;
    apoyos: HTMLElement[];
    frase: HTMLElement;
    ingresar: HTMLElement;
};

const RELIEVE = 24;
const CRECE = 0.35;

const entre = (valor: number, desde: number, hasta: number): number =>
    Math.min(1, Math.max(0, (valor - desde) / (hasta - desde)));

const suave = (t: number): number => t * t * (3 - 2 * t);

async function cargar(url: string): Promise<HTMLImageElement> {
    const imagen = new Image();
    imagen.crossOrigin = 'anonymous';
    imagen.src = url;
    await imagen.decode();

    return imagen;
}

export function animarEscena(capas: Capas, mapaUrl: string): () => void {
    const control = new AbortController();
    const { signal } = control;
    const medidas = { alto: 0, ancho: 0, recorrido: 1, ancha: false, sube: 0 };
    const cruce = { arriba: 0, abajo: 0, letraArriba: 0, letraAbajo: 0 };
    const meta = { p: 0, x: 0, y: 0 };
    const ahora = { p: 0, x: 0, y: 0 };
    let relieve: Relieve | null = null;
    let cuadro = 0;
    let antes = 0;
    let visible = true;
    let dibujado = '';

    const mostrar = (elemento: HTMLElement, opacidad: number): void => {
        elemento.style.opacity = String(opacidad);
        elemento.style.visibility = opacidad < 0.02 ? 'hidden' : 'visible';
    };

    const pintar = (): void => {
        const { alto, ancho, ancha } = medidas;
        const { p, x, y } = ahora;
        const lado = ancha ? suave(entre(p, 0.05, 0.95)) * ancho * 0.24 : 0;
        const frase = suave(entre(p, 0.55, 0.85));
        const apoyo = 1 - entre(p, 0.1, 0.38);
        const sube = -0.62 * alto * p - 5 * y;

        capas.fondo.style.transform = `translate3d(0, ${-0.08 * alto * p}px, 0)`;
        capas.palabra.style.transform = `translate3d(${-8 * x}px, ${sube}px, 0)`;
        capas.sombra.style.transform = `translate3d(${lado + 5 * x}px, 0, 0) scale(${1 + 0.55 * p})`;
        capas.sombra.style.opacity = String(
            ancha ? 1 - 0.68 * p : 1 - entre(p, 0.05, 0.5),
        );
        capas.contacto.style.opacity = String(1 - entre(p, 0, 0.22));
        capas.muela.style.transform = `translate3d(${lado + 16 * x}px, ${-medidas.sube * p + 10 * y}px, 0) scale(${1 + CRECE * p})`;
        capas.frase.style.transform = `translate3d(0, ${(1 - frase) * 0.08 * alto}px, 0)`;
        mostrar(capas.frase, frase);
        capas.apoyos.forEach((elemento) => mostrar(elemento, apoyo));
        mostrar(
            capas.ingresar,
            Math.max(
                entre(cruce.letraArriba + sube - cruce.abajo, 4, 44),
                entre(cruce.arriba - cruce.letraAbajo - sube, 4, 44),
            ),
        );

        const huella = `${x.toFixed(3)} ${y.toFixed(3)}`;

        if (relieve && huella !== dibujado) {
            relieve.dibujar(x * RELIEVE, y * RELIEVE);
            dibujado = huella;
        }
    };

    const avanzar = (tiempo: number): void => {
        const paso = Math.min(0.05, (tiempo - antes) / 1000 || 0.016);
        antes = tiempo;

        const acercar = (clave: 'p' | 'x' | 'y', ritmo: number): boolean => {
            const falta = meta[clave] - ahora[clave];
            const cerca = Math.abs(falta) < 0.0005;
            ahora[clave] = cerca
                ? meta[clave]
                : ahora[clave] + falta * (1 - Math.exp(-ritmo * paso));

            return cerca;
        };

        const quieto = [
            acercar('p', 14),
            acercar('x', 7),
            acercar('y', 7),
        ].every(Boolean);

        pintar();
        cuadro = quieto || !visible ? 0 : requestAnimationFrame(avanzar);
    };

    const despertar = (): void => {
        if (!cuadro && visible) {
            antes = performance.now();
            cuadro = requestAnimationFrame(avanzar);
        }
    };

    const leerScroll = (): void => {
        const { top } = capas.seccion.getBoundingClientRect();
        meta.p = entre(-top, 0, medidas.recorrido);
        despertar();
    };

    const medir = (): void => {
        medidas.alto = capas.escenario.clientHeight;
        medidas.ancho = capas.escenario.clientWidth;
        medidas.recorrido = Math.max(
            1,
            capas.seccion.offsetHeight - medidas.alto,
        );
        medidas.ancha = medidas.ancho >= 768;
        medidas.sube = medidas.alto * 0.12;

        if (!medidas.ancha) {
            const { offsetTop, offsetHeight } = capas.muela;
            const raices =
                offsetTop + offsetHeight * (0.5 + 0.45 * (1 + CRECE));
            medidas.sube = Math.max(
                medidas.sube,
                raices + 16 - capas.frase.offsetTop,
            );
        }

        const { palabra, ingresar } = capas;
        cruce.arriba = ingresar.offsetTop;
        cruce.abajo = ingresar.offsetTop + ingresar.offsetHeight;
        cruce.letraArriba = palabra.offsetTop;
        cruce.letraAbajo = palabra.offsetTop + palabra.offsetHeight;

        const densidad = Math.min(window.devicePixelRatio, 2) * (1 + CRECE);
        capas.lienzo.width = Math.round(capas.lienzo.clientWidth * densidad);
        capas.lienzo.height = Math.round(capas.lienzo.clientHeight * densidad);
        dibujado = '';
        leerScroll();
    };

    const inclinar = (): void => {
        let inicial: { beta: number; gamma: number } | null = null;

        window.addEventListener(
            'deviceorientation',
            ({ beta, gamma }) => {
                if (beta === null || gamma === null) {
                    return;
                }

                inicial ??= { beta, gamma };
                meta.x = entre(gamma - inicial.gamma, -22, 22) * 2 - 1;
                meta.y = entre(beta - inicial.beta, -22, 22) * 2 - 1;
                despertar();
            },
            { signal },
        );
    };

    const activarRelieve = async (): Promise<void> => {
        const [mapa] = await Promise.all([
            cargar(mapaUrl),
            capas.foto.decode(),
        ]);

        if (signal.aborted) {
            return;
        }

        relieve = crearRelieve(capas.lienzo, capas.foto, mapa);

        if (relieve) {
            dibujado = '';
            pintar();
            capas.muela.classList.add('muela-lista');
        }
    };

    const observador = new IntersectionObserver(([entrada]) => {
        visible = entrada.isIntersecting;
        leerScroll();
    });
    const tamano = new ResizeObserver(medir);

    medir();
    ahora.p = meta.p;
    pintar();
    observador.observe(capas.seccion);
    tamano.observe(capas.escenario);
    window.addEventListener('scroll', leerScroll, { passive: true, signal });
    capas.lienzo.addEventListener(
        'webglcontextlost',
        () => {
            relieve = null;
            capas.muela.classList.remove('muela-lista');
        },
        { signal },
    );

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        window.addEventListener(
            'pointermove',
            ({ clientX, clientY }) => {
                meta.x = (clientX / window.innerWidth) * 2 - 1;
                meta.y = (clientY / window.innerHeight) * 2 - 1;
                despertar();
            },
            { passive: true, signal },
        );
        document.documentElement.addEventListener(
            'pointerleave',
            () => {
                meta.x = 0;
                meta.y = 0;
                despertar();
            },
            { signal },
        );
    } else if (
        'DeviceOrientationEvent' in window &&
        !('requestPermission' in DeviceOrientationEvent)
    ) {
        inclinar();
    }

    activarRelieve().catch(() => undefined);

    return () => {
        control.abort();
        observador.disconnect();
        tamano.disconnect();
        cancelAnimationFrame(cuadro);
        capas.muela.classList.remove('muela-lista');

        for (const capa of [
            capas.fondo,
            capas.palabra,
            capas.sombra,
            capas.contacto,
            capas.muela,
            capas.frase,
            capas.ingresar,
            ...capas.apoyos,
        ]) {
            capa.removeAttribute('style');
        }
    };
}

export function seguirEntrada(escenario: HTMLElement): () => void {
    const arranque = document.getElementById('arranque');
    const primera = arranque?.querySelector('img');
    const entrada = primera?.getAnimations()[0];

    if (!arranque || !primera?.complete || !entrada) {
        arranque?.remove();

        return () => {};
    }

    escenario
        .querySelectorAll('.entra-muela, .entra-sombra, .entra-apoyo')
        .forEach((capa) =>
            capa.getAnimations().forEach((animacion) => {
                animacion.currentTime = entrada.currentTime;
            }),
        );

    // Espera a que se pinte
    const relevar = () => {
        arranque.classList.add('relevo');
        requestAnimationFrame(() =>
            requestAnimationFrame(() =>
                requestAnimationFrame(() => arranque.remove()),
            ),
        );
    };

    void entrada.finished.then(relevar, relevar);
    window.addEventListener('scroll', relevar, { once: true, passive: true });

    return () => {
        window.removeEventListener('scroll', relevar);
        arranque.remove();
    };
}

export function medirPalabra(palabra: HTMLElement): number {
    const contexto = document.createElement('canvas').getContext('2d');
    const { fontFamily, fontWeight } = getComputedStyle(palabra);

    if (!contexto) {
        return 0;
    }

    contexto.font = `${fontWeight} 1000px ${fontFamily}`;
    const tinta = contexto.measureText(
        (palabra.textContent ?? '').toUpperCase(),
    );

    return (tinta.actualBoundingBoxLeft + tinta.actualBoundingBoxRight) / 1000;
}
