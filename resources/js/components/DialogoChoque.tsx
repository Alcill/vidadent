import Boton from '@/components/Boton';
import Dialogo from '@/components/Dialogo';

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
    const total = choque?.citas.length ?? 0;

    return (
        <Dialogo
            abierto={choque !== null}
            titulo={
                total === 1 ? 'Choca con una cita' : `Choca con ${total} citas`
            }
            onCerrar={onCerrar}
            acciones={
                <>
                    <Boton type="button" variante="velo" onClick={onCerrar}>
                        Volver
                    </Boton>
                    <Boton
                        type="button"
                        procesando={procesando}
                        onClick={() => choque && onConfirmar(choque)}
                    >
                        Guardar igual
                    </Boton>
                </>
            }
        >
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
        </Dialogo>
    );
}
