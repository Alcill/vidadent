import { armarLogo, avanceDe, sacarMuela } from '@/lib/logo';
import { crearRelieve } from '@/lib/relieve';
import type { Relieve } from '@/lib/relieve';

type Capas = {
    escena: HTMLElement;
    fija: HTMLElement | null;
    piezas: HTMLElement[];
    luz: HTMLElement;
    palabra: HTMLElement;
    muela: HTMLElement;
    sombra: HTMLElement;
    foto: HTMLImageElement;
    lienzo: HTMLCanvasElement;
};

const RELIEVE = 24;
const GIRO = 9;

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
    const meta = { baja: 0, x: 0, y: 0 };
    const ahora = { baja: 0, x: 0, y: 0 };
    let relieve: Relieve | null = null;
    let cuadro = 0;
    let antes = 0;
    let visible = true;
    let dibujado = '';

    const pintar = (): void => {
        const { baja, x, y } = ahora;

        if (capas.fija) {
            const avance = avanceDe(baja, capas.escena, capas.fija);
            sacarMuela(
                avance,
                { x, y, giro: GIRO },
                { ...capas, fija: capas.fija },
            );
            armarLogo(avance, { x, y }, capas.piezas);
        } else {
            soltarCapas();
        }

        const huella = `${x.toFixed(3)} ${y.toFixed(3)}`;

        if (relieve && huella !== dibujado) {
            relieve.dibujar(x * RELIEVE, y * RELIEVE);
            dibujado = huella;
        }
    };

    const soltarCapas = (): void => {
        const { baja, x, y } = ahora;

        capas.luz.style.transform = `translate3d(${-10 * x}px, ${0.15 * baja}px, 0)`;
        capas.palabra.style.transform = `translate3d(${-10 * x}px, ${0.42 * baja - 4 * y}px, 0)`;
        capas.muela.style.transform = `perspective(1100px) translate3d(${14 * x}px, ${-0.28 * baja + 8 * y}px, 0) rotateX(${-0.5 * GIRO * y}deg) rotateY(${GIRO * x}deg) rotateZ(${0.012 * baja}deg)`;
        capas.sombra.style.opacity = `${Math.max(0, 1 - baja / 260)}`;
    };

    const avanzar = (tiempo: number): void => {
        const paso = Math.min(0.05, (tiempo - antes) / 1000 || 0.016);
        antes = tiempo;

        const acercar = (clave: 'baja' | 'x' | 'y', ritmo: number): boolean => {
            const falta = meta[clave] - ahora[clave];
            const cerca = Math.abs(falta) < (clave === 'baja' ? 0.1 : 0.0005);
            ahora[clave] = cerca
                ? meta[clave]
                : ahora[clave] + falta * (1 - Math.exp(-ritmo * paso));

            return cerca;
        };

        const quieto = [
            acercar('baja', 18),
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
        meta.baja = Math.min(
            Math.max(0, window.scrollY),
            capas.escena.offsetHeight,
        );
        despertar();
    };

    const medir = (): void => {
        const densidad = Math.min(window.devicePixelRatio, 2);
        capas.lienzo.width = Math.round(capas.lienzo.clientWidth * densidad);
        capas.lienzo.height = Math.round(capas.lienzo.clientHeight * densidad);
        dibujado = '';
        leerScroll();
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
    ahora.baja = meta.baja;
    pintar();
    observador.observe(capas.escena);
    tamano.observe(capas.escena);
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
    }

    activarRelieve().catch(() => undefined);

    return () => {
        control.abort();
        observador.disconnect();
        tamano.disconnect();
        cancelAnimationFrame(cuadro);
        capas.muela.classList.remove('muela-lista');

        for (const capa of [
            capas.luz,
            capas.palabra,
            capas.muela,
            capas.sombra,
        ]) {
            capa.removeAttribute('style');
        }

        for (const pieza of capas.piezas) {
            pieza.style.removeProperty('transform');
            pieza.style.removeProperty('opacity');
        }
    };
}

export function seguirEntrada(escena: HTMLElement): () => void {
    const arranque = document.getElementById('arranque');
    const primera = arranque?.querySelector('img');
    const entrada = primera?.getAnimations()[0];

    if (!arranque || !primera?.complete || !entrada) {
        arranque?.remove();

        return () => {};
    }

    escena.querySelectorAll('.entra-muela, .entra-apoyo').forEach((capa) =>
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
