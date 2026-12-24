type Punto = { x: number; y: number };

type Entrada = {
    desde: number;
    visible: number;
    hasta: number;
    /** En partes de la pantalla. */
    x: number;
    y: number;
    giro: number;
    escala: number;
    sigue: Punto;
};

// De atrás hacia adelante
const entradas: Entrada[] = [
    {
        desde: 0.26,
        visible: 0.46,
        hasta: 0.82,
        x: 0.44,
        y: -0.46,
        giro: 42,
        escala: 1.9,
        sigue: { x: -10, y: -6 },
    },
    {
        desde: 0.16,
        visible: 0.38,
        hasta: 0.76,
        x: -0.38,
        y: 0.34,
        giro: -24,
        escala: 0.55,
        sigue: { x: -10, y: -6 },
    },
    {
        desde: 0.42,
        visible: 0.88,
        hasta: 0.88,
        x: 0.3,
        y: 0,
        giro: 0,
        escala: 1.5,
        sigue: { x: 8, y: 5 },
    },
    {
        desde: 0.64,
        visible: 0.94,
        hasta: 0.94,
        x: 0,
        y: 0.16,
        giro: 0,
        escala: 1,
        sigue: { x: 8, y: 5 },
    },
];

const entero: Entrada = {
    desde: 0.2,
    visible: 0.5,
    hasta: 0.88,
    x: 0,
    y: 0.06,
    giro: 0,
    escala: 0.3,
    sigue: { x: -8, y: -5 },
};

function tramo(avance: number, desde: number, hasta: number): number {
    return Math.min(1, Math.max(0, (avance - desde) / (hasta - desde)));
}

export function avanceDe(
    baja: number,
    escena: HTMLElement,
    fija: HTMLElement,
): number {
    return tramo(baja, 0, escena.offsetHeight - fija.offsetHeight);
}

export function sacarMuela(
    avance: number,
    { x, y, giro }: Punto & { giro: number },
    capas: Record<'fija' | 'luz' | 'palabra' | 'muela' | 'sombra', HTMLElement>,
): void {
    const alto = capas.fija.offsetHeight;
    const apagada = tramo(avance, 0.06, 0.32);
    const fuera = tramo(avance, 0, 0.6);

    capas.luz.style.transform = `translate3d(${-10 * x}px, 0, 0) scale(${1 + 0.25 * avance})`;
    capas.palabra.style.transform = `translate3d(${-10 * x}px, ${-0.06 * alto * apagada - 4 * y}px, 0) scale(${1 - 0.04 * apagada})`;
    capas.palabra.style.opacity = `${1 - apagada}`;
    capas.muela.style.transform = `perspective(1100px) translate3d(${14 * x}px, ${-1.12 * alto * fuera + 8 * y}px, 0) rotateX(${-0.5 * giro * y}deg) rotateY(${giro * x}deg) rotateZ(${9 * fuera}deg) scale(${1 + 0.12 * fuera})`;
    capas.sombra.style.opacity = `${1 - tramo(avance, 0, 0.3)}`;
}

export function armarLogo(
    avance: number,
    { x, y }: Punto,
    piezas: HTMLElement[],
): void {
    piezas.forEach((pieza, i) => {
        const entrada = piezas.length === 1 ? entero : entradas[i];
        const falta = 1 - tramo(avance, entrada.desde, entrada.hasta);
        const izquierda =
            entrada.x * window.innerWidth * falta + entrada.sigue.x * x;
        const arriba =
            entrada.y * window.innerHeight * falta + entrada.sigue.y * y;

        pieza.style.opacity = `${tramo(avance, entrada.desde, entrada.visible)}`;
        pieza.style.transform = `translate3d(${izquierda}px, ${arriba}px, 0) rotate(${entrada.giro * falta}deg) scale(${1 + (entrada.escala - 1) * falta})`;
    });
}
