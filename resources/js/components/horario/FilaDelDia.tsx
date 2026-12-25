import { Plus } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useRef, useState } from 'react';
import Borde from '@/components/horario/Borde';
import EditarTramo from '@/components/horario/EditarTramo';
import Interruptor from '@/components/Interruptor';
import { hora } from '@/lib/agenda';
import type { Horas, Lado } from '@/lib/horario';
import {
    agregarAlFinal,
    agregarEn,
    limites,
    mover as moverBorde,
} from '@/lib/horario';

type Props = {
    nombre: string;
    tramos: Horas[];
    escala: Horas;
    error?: string;
    onCambiar: (tramos: Horas[]) => void;
    onPrender: (abierto: boolean) => void;
    onAmpliar: (lado: Lado) => number;
};

const palabras: Record<Lado, string> = { desde: 'abre', hasta: 'cierra' };

function Barra({
    nombre,
    tramos,
    indice,
    escala,
    onCambiar,
    onAmpliar,
}: Omit<Props, 'error' | 'onPrender'> & { indice: number }) {
    const boton = useRef<HTMLButtonElement>(null);
    const arrastro = useRef(false);
    const [editando, setEditando] = useState(false);
    const { desde, hasta } = tramos[indice];
    const largo = escala.hasta - escala.desde;
    const cual = tramos.length > 1 ? `${nombre}, tramo ${indice + 1}` : nombre;
    const mover = (lado: Lado, minuto: number) =>
        onCambiar(moverBorde(tramos, indice, lado, minuto));

    return (
        <div
            className="barra"
            style={{
                left: `${((desde - escala.desde) * 100) / largo}%`,
                width: `${((hasta - desde) * 100) / largo}%`,
            }}
        >
            <button
                ref={boton}
                type="button"
                aria-label={`${cual}, ${hora(desde)} a ${hora(hasta)}`}
                aria-haspopup="dialog"
                onPointerDown={() => {
                    arrastro.current = false;
                }}
                onClick={() => !arrastro.current && setEditando(true)}
            >
                <span>{hora(desde)}</span>
                <span>{hora(hasta)}</span>
            </button>
            {(['desde', 'hasta'] as const).map((lado) => (
                <Borde
                    key={lado}
                    lado={lado}
                    etiqueta={`${cual}, ${palabras[lado]}`}
                    valor={tramos[indice][lado]}
                    {...limites(tramos, indice, lado)}
                    escala={escala}
                    onMover={(minuto) => mover(lado, minuto)}
                    onAmpliar={onAmpliar}
                    onArrastrar={() => {
                        arrastro.current = true;
                    }}
                />
            ))}
            {editando && (
                <EditarTramo
                    ancla={boton}
                    etiqueta={cual}
                    tramos={tramos}
                    indice={indice}
                    onMover={mover}
                    onQuitar={() =>
                        onCambiar(tramos.filter((_, i) => i !== indice))
                    }
                    onCerrar={() => setEditando(false)}
                />
            )}
        </div>
    );
}

export default function FilaDelDia(props: Props) {
    const { nombre, tramos, escala, error, onCambiar, onPrender } = props;
    const abierto = tramos.length > 0;

    const tocarRiel = (e: MouseEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) {
            return;
        }

        const { left, width } = e.currentTarget.getBoundingClientRect();

        onCambiar(
            agregarEn(
                tramos,
                escala.desde +
                    ((e.clientX - left) / width) *
                        (escala.hasta - escala.desde),
            ),
        );
    };

    return (
        <li className="fila-horario" data-cerrado={!abierto || undefined}>
            <Interruptor
                etiqueta={nombre}
                activo={abierto}
                onChange={onPrender}
            />
            <h2>{nombre}</h2>
            <div data-riel className="riel" onClick={tocarRiel}>
                {abierto ? (
                    tramos.map((_, i) => (
                        <Barra key={i} indice={i} {...props} />
                    ))
                ) : (
                    <p>Cerrado</p>
                )}
            </div>
            <button
                type="button"
                aria-label={`Agregar tramo, ${nombre.toLowerCase()}`}
                onClick={() => onCambiar(agregarAlFinal(tramos))}
                className="redondo"
            >
                <Plus className="size-5" aria-hidden />
            </button>
            {error && (
                <p role="alert" className="fila-horario-error">
                    {error}
                </p>
            )}
        </li>
    );
}
