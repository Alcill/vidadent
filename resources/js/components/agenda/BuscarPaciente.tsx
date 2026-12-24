import type { KeyboardEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import Boton from '@/components/Boton';
import { clasesEtiqueta, Notas } from '@/components/Campo';
import type { Ficha } from '@/lib/agenda';
import { telefonoLegible } from '@/lib/citas';
import { pedir } from '@/lib/pedir';
import { cn } from '@/lib/utils';
import { pacientes } from '@/routes/agenda';

type Props = {
    error?: string;
    onElegir: (ficha: Ficha) => void;
    onCrear: (texto: string) => void;
};

const MINIMO = 2;

export default function BuscarPaciente({ error, onElegir, onCrear }: Props) {
    const [texto, setTexto] = useState('');
    const [traido, setTraido] = useState<{
        busca: string;
        fichas: Ficha[];
        fallo: boolean;
    }>({ busca: '', fichas: [], fallo: false });
    const [marcada, setMarcada] = useState(0);
    const entrada = useRef<HTMLInputElement>(null);
    const busca = texto.trim();

    useEffect(() => {
        entrada.current?.focus();
    }, []);

    useEffect(() => {
        if (busca.length < MINIMO) {
            return;
        }

        const control = new AbortController();
        const espera = window.setTimeout(() => {
            pedir<{ fichas: Ficha[] }>(pacientes.url(), {
                signal: control.signal,
                datos: { busca },
            })
                .then(({ fichas }) =>
                    setTraido({ busca, fichas, fallo: false }),
                )
                .catch(() => {
                    if (!control.signal.aborted) {
                        setTraido({ busca, fichas: [], fallo: true });
                    }
                });
        }, 180);

        return () => {
            window.clearTimeout(espera);
            control.abort();
        };
    }, [busca]);

    const abierta = busca.length >= MINIMO;
    const fichas = abierta ? traido.fichas : [];
    const llego = traido.busca === busca;
    const total = fichas.length + 1;

    const elegir = (indice: number) =>
        indice < fichas.length ? onElegir(fichas[indice]) : onCrear(busca);

    const teclear = (e: KeyboardEvent) => {
        if (!abierta) {
            if (e.key === 'Enter') {
                e.preventDefault();
            }

            return;
        }

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setMarcada(
                (marcada + (e.key === 'ArrowDown' ? 1 : total - 1)) % total,
            );
        } else if (e.key === 'Enter') {
            e.preventDefault();

            if (llego) {
                elegir(Math.min(marcada, total - 1));
            }
        }
    };

    const opcion = (indice: number) => ({
        id: `paciente-opcion-${indice}`,
        role: 'option',
        tabIndex: -1,
        'aria-selected': indice === marcada,
        onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
        onClick: () => elegir(indice),
        className: cn(
            'flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-2 text-left text-lg hover:bg-velo lg:text-xl',
            indice === marcada && 'bg-velo',
        ),
    });

    return (
        <div>
            <label htmlFor="busca" className={clasesEtiqueta}>
                Paciente
            </label>
            <input
                ref={entrada}
                id="busca"
                type="text"
                role="combobox"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                placeholder="Nombre o celular"
                maxLength={100}
                value={texto}
                aria-expanded={abierta}
                aria-controls="pacientes"
                aria-activedescendant={
                    abierta ? `paciente-opcion-${marcada}` : undefined
                }
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'busca-error' : undefined}
                onChange={(e) => {
                    setTexto(e.target.value);
                    setMarcada(0);
                }}
                onKeyDown={teclear}
                className="campo"
            />
            <Notas nombre="busca" error={error} />
            {!abierta && (
                <Boton
                    type="button"
                    variante="velo"
                    tamano="medio"
                    className="mt-5 w-full"
                    onClick={() => onCrear(busca)}
                >
                    Paciente nuevo
                </Boton>
            )}
            {abierta && (
                <div
                    id="pacientes"
                    role="listbox"
                    aria-label="Pacientes"
                    className="mt-3 grid gap-1 lg:grid-cols-2"
                >
                    {fichas.map((ficha, i) => (
                        <div key={ficha.id} {...opcion(i)}>
                            <span className="min-w-0 font-semibold break-words">
                                {ficha.nombre}
                            </span>
                            <span className="shrink-0 text-suave tabular-nums">
                                {telefonoLegible(ficha.telefono)}
                            </span>
                        </div>
                    ))}
                    {llego && traido.fallo && (
                        <p role="alert" className="px-4 py-2 text-error">
                            No se pudo buscar. Prueba otra vez.
                        </p>
                    )}
                    <div {...opcion(fichas.length)}>
                        <span className="font-semibold underline underline-offset-4">
                            Paciente nuevo
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
