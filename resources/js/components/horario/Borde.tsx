import type { KeyboardEvent, PointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { hora } from '@/lib/agenda';
import type { Horas, Lado } from '@/lib/horario';
import { MEDIA } from '@/lib/horario';

type Props = {
    lado: Lado;
    etiqueta: string;
    valor: number;
    min: number;
    max: number;
    escala: Horas;
    onMover: (minuto: number) => void;
    onAmpliar: (lado: Lado) => number;
    onArrastrar: () => void;
};

const UMBRAL = 5;
const FUERA = 10;
const CADA = 350;

type Arrastre = { x: number; inicial: number; activo: boolean };

export default function Borde({
    lado,
    etiqueta,
    valor,
    min,
    max,
    escala,
    onMover,
    onAmpliar,
    onArrastrar,
}: Props) {
    const arrastre = useRef<Arrastre | null>(null);
    const ampliando = useRef<number | null>(null);
    const ultimo = useRef({ onAmpliar, onMover });
    const [moviendo, setMoviendo] = useState(false);

    useEffect(() => {
        ultimo.current = { onAmpliar, onMover };
    });

    const dejarDeAmpliar = () => {
        window.clearInterval(ampliando.current ?? undefined);
        ampliando.current = null;
    };

    useEffect(() => dejarDeAmpliar, []);

    const ampliar = (hacia: Lado) => {
        ampliando.current ??= window.setInterval(() => {
            ultimo.current.onMover(ultimo.current.onAmpliar(hacia));
        }, CADA);
    };

    const alMover = (e: PointerEvent<HTMLSpanElement>) => {
        const actual = arrastre.current;

        if (
            !actual ||
            (!actual.activo && Math.abs(e.clientX - actual.x) < UMBRAL)
        ) {
            return;
        }

        if (!actual.activo) {
            actual.activo = true;
            setMoviendo(true);
            onArrastrar();
        }

        const { left, right, width } = e.currentTarget
            .closest('[data-riel]')!
            .getBoundingClientRect();

        if (e.clientX > right + FUERA || e.clientX < left - FUERA) {
            ampliar(e.clientX < left ? 'desde' : 'hasta');

            return;
        }

        dejarDeAmpliar();
        onMover(
            escala.desde +
                ((e.clientX - left) / width) * (escala.hasta - escala.desde),
        );
    };

    const soltar = () => {
        arrastre.current = null;
        dejarDeAmpliar();
        setMoviendo(false);
    };

    const teclear = (e: KeyboardEvent) => {
        const destino = {
            ArrowLeft: valor - MEDIA,
            ArrowDown: valor - MEDIA,
            ArrowRight: valor + MEDIA,
            ArrowUp: valor + MEDIA,
            Home: min,
            End: max,
        }[e.key];

        if (destino !== undefined) {
            e.preventDefault();
            onMover(destino);
        }
    };

    return (
        <span
            role="slider"
            tabIndex={0}
            aria-label={etiqueta}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={valor}
            aria-valuetext={hora(valor)}
            className="borde"
            data-lado={lado}
            data-moviendo={moviendo ? hora(valor) : undefined}
            onKeyDown={teclear}
            onPointerDown={(e) => {
                if (e.button === 0) {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    arrastre.current = {
                        x: e.clientX,
                        inicial: valor,
                        activo: false,
                    };
                }
            }}
            onPointerMove={alMover}
            onPointerUp={soltar}
            onPointerCancel={() => {
                if (arrastre.current?.activo) {
                    onMover(arrastre.current.inicial);
                }

                soltar();
            }}
        />
    );
}
