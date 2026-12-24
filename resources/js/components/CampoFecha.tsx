import { CalendarDays } from 'lucide-react';
import { useRef, useState } from 'react';
import Almanaque from '@/components/Almanaque';
import { clasesEtiqueta, describir, Notas } from '@/components/Campo';
import type { Cerrados } from '@/lib/calendario';
import { escribirFecha, esFecha, leerFecha, ULTIMA } from '@/lib/calendario';

type Props = {
    nombre: string;
    etiqueta: string;
    valor: string;
    hoy: string;
    min: string;
    cerrados: Cerrados;
    error?: string;
    onCambiar: (valor: string) => void;
};

export default function CampoFecha({
    nombre,
    etiqueta,
    valor,
    hoy,
    min,
    cerrados,
    error,
    onCambiar,
}: Props) {
    const boton = useRef<HTMLButtonElement>(null);
    const [abierto, setAbierto] = useState(false);
    const [borrador, setBorrador] = useState<string | null>(null);

    return (
        <div>
            <label htmlFor={nombre} className={clasesEtiqueta}>
                {etiqueta}
            </label>
            <div className="relative">
                <input
                    id={nombre}
                    name={nombre}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="dd/mm/aaaa"
                    required
                    value={borrador ?? escribirFecha(valor)}
                    onChange={({ target }) => {
                        setBorrador(target.value);
                        onCambiar(leerFecha(target.value) ?? target.value);
                    }}
                    onBlur={() => setBorrador(null)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describir(nombre, undefined, error)}
                    className="campo pr-16 tabular-nums"
                />
                <button
                    ref={boton}
                    type="button"
                    aria-label={`Calendario, ${etiqueta.toLowerCase()}`}
                    aria-haspopup="dialog"
                    aria-expanded={abierto}
                    onClick={() => setAbierto(true)}
                    className="absolute inset-y-0 right-0 grid w-14 place-items-center rounded-2xl text-suave hover:text-blanco"
                >
                    <CalendarDays className="size-6" aria-hidden />
                </button>
            </div>
            <Notas nombre={nombre} error={error} />
            {abierto && (
                <Almanaque
                    boton={boton}
                    elegido={esFecha(valor) ? valor : null}
                    hoy={hoy}
                    cerrados={cerrados}
                    min={min}
                    max={ULTIMA}
                    onCerrar={() => setAbierto(false)}
                    onElegir={(fecha) => {
                        onCambiar(fecha);
                        setAbierto(false);
                    }}
                />
            )}
        </div>
    );
}
