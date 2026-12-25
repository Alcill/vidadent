import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';

type Props = {
    abierto: boolean;
    titulo: string;
    onCerrar: () => void;
    children: ReactNode;
    acciones: ReactNode;
};

export default function Dialogo({
    abierto,
    titulo,
    onCerrar,
    children,
    acciones,
}: Props) {
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (abierto) {
            dialogo.current?.showModal();
        } else {
            dialogo.current?.close();
        }
    }, [abierto]);

    return (
        <dialog
            ref={dialogo}
            onClose={onCerrar}
            aria-label={titulo}
            className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] flex-col rounded-panel bg-panel p-5 text-texto shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] backdrop:bg-[rgb(3_10_13/0.75)] open:flex sm:p-8"
        >
            <h2 className="text-3xl leading-tight font-medium tracking-[-0.03em]">
                {titulo}
            </h2>
            {children}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:*:flex-1">
                {acciones}
            </div>
        </dialog>
    );
}
