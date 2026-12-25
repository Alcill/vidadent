import type { RefObject } from 'react';
import { useState } from 'react';
import FlechasDeMes from '@/components/FlechasDeMes';
import Flotante from '@/components/Flotante';
import Mes, { filasDelMes } from '@/components/Mes';
import type { Cerrados } from '@/lib/calendario';
import { acotar, estaCerrado } from '@/lib/calendario';
import { mayuscula, partesDelDia } from '@/lib/citas';

type Props = {
    boton: RefObject<HTMLButtonElement | null>;
    elegido: string;
    hoy: string;
    cerrados: Cerrados;
    min: string;
    max: string;
    onElegir: (fecha: string) => void;
    onCerrar: () => void;
};

export default function Almanaque({
    boton,
    elegido,
    hoy,
    cerrados,
    min,
    max,
    onElegir,
    onCerrar,
}: Props) {
    const [cursor, setCursor] = useState(() => acotar(elegido, min, max));
    const { mes, ano } = partesDelDia(cursor);
    const limites = { cursor, min, max, onCursor: setCursor };

    return (
        <Flotante
            ancla={boton}
            etiqueta="Calendario"
            alto={filasDelMes(cursor)}
            onCerrar={onCerrar}
        >
            <div className="mb-2 flex flex-wrap items-center gap-2">
                <h2
                    aria-live="polite"
                    className="mr-auto pl-2 text-[1.375rem] leading-tight font-semibold tracking-[-0.02em]"
                >
                    {mayuscula(mes)} {ano}
                </h2>
                {elegido !== hoy && hoy >= min && hoy <= max && (
                    <button
                        type="button"
                        className="pildora"
                        onClick={() => onElegir(hoy)}
                    >
                        Hoy
                    </button>
                )}
                <FlechasDeMes {...limites} />
            </div>
            <Mes
                {...limites}
                className="almanaque-mes"
                hoy={hoy}
                elegido={(fecha) => fecha === elegido}
                detalle={(fecha) => {
                    const cerrado = estaCerrado(fecha, cerrados);

                    return {
                        dice: [cerrado && 'cerrado'],
                        datos: { 'data-cerrado': cerrado ? '' : undefined },
                    };
                }}
                onElegir={onElegir}
            />
        </Flotante>
    );
}
