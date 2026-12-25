import type { ReactNode, RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';

type Props = {
    ancla: RefObject<HTMLElement | null>;
    etiqueta: string;
    alto?: number;
    onCerrar: () => void;
    children: ReactNode;
};

const BORDE = 8;

function ubicar(cuadro: HTMLElement, ancla: HTMLElement) {
    const { right, top, bottom } = ancla.getBoundingClientRect();
    const { offsetWidth: ancho, offsetHeight: alto } = cuadro;
    const { clientWidth, clientHeight } = document.documentElement;
    const abajo = bottom + BORDE;
    const entraAbajo = abajo + alto <= clientHeight - BORDE;
    const y = entraAbajo ? abajo : top - BORDE - alto;
    const entre = (valor: number, limite: number) =>
        Math.max(BORDE, Math.min(valor, limite - BORDE));

    cuadro.style.setProperty(
        '--x',
        `${entre(right - ancho, clientWidth - ancho)}px`,
    );
    cuadro.style.setProperty('--y', `${entre(y, clientHeight - alto)}px`);
    cuadro.dataset.hacia = entraAbajo ? 'abajo' : 'arriba';
}

/**
 * Sale del ancla, o de abajo en celular.
 */
export default function Flotante({
    ancla,
    etiqueta,
    alto,
    onCerrar,
    children,
}: Props) {
    const cuadro = useRef<HTMLDialogElement>(null);

    useLayoutEffect(() => {
        const dialogo = cuadro.current;
        const boton = ancla.current;

        if (!dialogo || !boton) {
            return;
        }

        const mover = () => ubicar(dialogo, boton);

        dialogo.showModal();
        mover();
        dialogo
            .querySelector<HTMLElement>('[data-cursor]')
            ?.focus({ preventScroll: true });
        window.addEventListener('resize', mover);
        window.addEventListener('scroll', mover, { passive: true });

        return () => {
            window.removeEventListener('resize', mover);
            window.removeEventListener('scroll', mover);
            dialogo.close();
        };
    }, [ancla]);

    useLayoutEffect(() => {
        if (cuadro.current && ancla.current) {
            ubicar(cuadro.current, ancla.current);
        }
    }, [alto, ancla]);

    // Safari no enfoca al tocar
    useEffect(() => {
        const boton = ancla.current;

        return () => boton?.focus({ preventScroll: true });
    }, [ancla]);

    return (
        <dialog
            ref={cuadro}
            aria-label={etiqueta}
            className="flotante"
            onCancel={(e) => {
                e.preventDefault();
                onCerrar();
            }}
            onClose={({ currentTarget }) => !currentTarget.open && onCerrar()}
            onClick={({ target, currentTarget }) =>
                target === currentTarget && onCerrar()
            }
        >
            <div className="flotante-hoja">{children}</div>
        </dialog>
    );
}
