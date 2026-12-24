import { useEffect, useRef } from 'react';
import Boton from '@/components/Boton';

export type Choque = {
    citas: { id: number; paciente: string; servicio: string; cuando: string }[];
};

type Props = {
    choque: Choque | null;
    procesando: boolean;
    onCerrar: () => void;
    onConfirmar: (choque: Choque) => void;
};

export default function DialogoChoque({
    choque,
    procesando,
    onCerrar,
    onConfirmar,
}: Props) {
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (choque) {
            dialogo.current?.showModal();
        } else {
            dialogo.current?.close();
        }
    }, [choque]);

    const total = choque?.citas.length ?? 0;

    return (
        <dialog
            ref={dialogo}
            onClose={onCerrar}
            aria-labelledby="choque-titulo"
            className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] flex-col rounded-panel bg-panel p-5 text-texto shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] backdrop:bg-[rgb(3_10_13/0.75)] open:flex sm:p-8"
        >
            <h2
                id="choque-titulo"
                className="text-3xl leading-tight font-medium tracking-[-0.03em]"
            >
                {total === 1
                    ? 'Choca con una cita'
                    : `Choca con ${total} citas`}
            </h2>
            <p className="mt-2 text-lg">
                Las citas siguen en pie. Tendrás que moverlas o cancelarlas.
            </p>
            <ul className="mt-5 min-h-0 overflow-y-auto border-y border-linea">
                {choque?.citas.map((cita) => (
                    <li
                        key={cita.id}
                        className="border-b border-linea py-3 last:border-b-0"
                    >
                        <p className="text-xl font-semibold break-words">
                            {cita.paciente}
                        </p>
                        <p className="text-suave tabular-nums first-letter:uppercase">
                            {cita.cuando}
                        </p>
                    </li>
                ))}
            </ul>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:*:flex-1">
                <Boton
                    type="button"
                    variante="velo"
                    onClick={() => dialogo.current?.close()}
                >
                    Volver
                </Boton>
                <Boton
                    type="button"
                    procesando={procesando}
                    onClick={() => choque && onConfirmar(choque)}
                >
                    Guardar igual
                </Boton>
            </div>
        </dialog>
    );
}
