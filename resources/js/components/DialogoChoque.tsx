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
            className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] flex-col rounded-control bg-blanco p-5 text-tinta backdrop:bg-tinta/60 open:flex sm:p-8"
        >
            <h2 id="choque-titulo" className="text-2xl font-semibold">
                {total === 1
                    ? 'Hay una cita reservada que choca'
                    : `Hay ${total} citas reservadas que chocan`}
            </h2>
            <p className="mt-2 text-tinta-suave">
                Todavía no guardamos nada. Si guardas igual, las citas siguen en
                pie y te toca avisar a cada paciente.
            </p>
            <ul className="mt-5 min-h-0 overflow-y-auto border-y border-linea">
                {choque?.citas.map((cita) => (
                    <li
                        key={cita.id}
                        className="border-b border-linea py-3 last:border-b-0"
                    >
                        <p className="font-semibold break-words">
                            {cita.paciente}
                        </p>
                        <p>{cita.servicio}</p>
                        <p className="text-tinta-suave tabular-nums first-letter:uppercase">
                            {cita.cuando}
                        </p>
                    </li>
                ))}
            </ul>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
                <Boton
                    type="button"
                    variante="secundario"
                    onClick={() => dialogo.current?.close()}
                >
                    Volver sin guardar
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
