import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';

type Props = {
    abierta: boolean;
    titulo: string;
    onCerrar: () => void;
    children: ReactNode;
};

export default function Hoja({ abierta, titulo, onCerrar, children }: Props) {
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const hoja = dialogo.current;

        if (abierta && !hoja?.open) {
            hoja?.showModal();
        } else if (!abierta && hoja?.open) {
            hoja.close();
        }
    }, [abierta]);

    return (
        <dialog
            ref={dialogo}
            aria-label={titulo}
            className="hoja"
            onCancel={(e) => {
                e.preventDefault();
                onCerrar();
            }}
            onClose={() => abierta && onCerrar()}
            onClick={(e) => e.target === e.currentTarget && onCerrar()}
        >
            <div className="flex min-h-full flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
                <div className="sticky top-0 z-10 -mx-2 flex items-center justify-between gap-4 bg-blanco px-2 py-3">
                    <h2 className="text-lg font-semibold">{titulo}</h2>
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="-mr-3 inline-flex min-h-11 items-center rounded-control px-3 font-semibold underline decoration-1 underline-offset-4 hover:decoration-2 active:bg-fondo"
                    >
                        Cerrar
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}
