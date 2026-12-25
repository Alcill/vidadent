import type { RefObject } from 'react';
import Boton from '@/components/Boton';
import Flotante from '@/components/Flotante';
import Selector from '@/components/Selector';
import { hora } from '@/lib/agenda';
import type { Horas, Lado } from '@/lib/horario';
import { limites, MEDIA } from '@/lib/horario';

type Props = {
    ancla: RefObject<HTMLButtonElement | null>;
    etiqueta: string;
    tramos: Horas[];
    indice: number;
    onMover: (lado: Lado, minuto: number) => void;
    onQuitar: () => void;
    onCerrar: () => void;
};

const lados: { lado: Lado; texto: string }[] = [
    { lado: 'desde', texto: 'Desde' },
    { lado: 'hasta', texto: 'Hasta' },
];

export default function EditarTramo({
    ancla,
    etiqueta,
    tramos,
    indice,
    onMover,
    onQuitar,
    onCerrar,
}: Props) {
    return (
        <Flotante ancla={ancla} etiqueta={etiqueta} onCerrar={onCerrar}>
            <div className="grid grid-cols-2 gap-3 max-lg:px-2">
                {lados.map(({ lado, texto }) => {
                    const { min, max } = limites(tramos, indice, lado);

                    return (
                        <Selector
                            key={lado}
                            nombre={`tramo-${lado}`}
                            etiqueta={texto}
                            data-cursor={lado === 'desde' ? '' : undefined}
                            value={tramos[indice][lado]}
                            onChange={(e) =>
                                onMover(lado, Number(e.target.value))
                            }
                        >
                            {Array.from(
                                { length: (max - min) / MEDIA + 1 },
                                (_, i) => min + i * MEDIA,
                            ).map((minuto) => (
                                <option key={minuto} value={minuto}>
                                    {hora(minuto)}
                                </option>
                            ))}
                        </Selector>
                    );
                })}
                <Boton type="button" variante="velo" onClick={onQuitar}>
                    Quitar
                </Boton>
                <Boton type="button" variante="blanco" onClick={onCerrar}>
                    Listo
                </Boton>
            </div>
        </Flotante>
    );
}
