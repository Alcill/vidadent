import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import FormularioBloqueo from '@/components/FormularioBloqueo';
import MarcoAjustes from '@/layouts/MarcoAjustes';
import type { Cerrados } from '@/lib/calendario';
import { cn } from '@/lib/utils';
import { quitar } from '@/routes/bloqueos';

type Props = {
    bloqueos: { id: number; cuando: string; motivo: string | null }[];
    hoy: string;
    cerrados: Cerrados;
};

export default function Bloqueos({ bloqueos, hoy, cerrados }: Props) {
    return (
        <MarcoAjustes titulo="Bloqueos">
            <div
                className={cn(
                    'grid flex-1 grid-cols-[minmax(0,1fr)] gap-8',
                    bloqueos.length > 0 &&
                        'content-start xl:grid-cols-2 xl:gap-10',
                )}
            >
                <FormularioBloqueo hoy={hoy} cerrados={cerrados} />
                {bloqueos.length > 0 && (
                    <ul
                        aria-label="Bloqueos próximos"
                        className="filas content-start"
                    >
                        {bloqueos.map((bloqueo) => (
                            <li key={bloqueo.id}>
                                <div className="fila rayado grid-cols-[minmax(0,1fr)_auto] gap-4 py-3">
                                    <div className="min-w-0 break-words">
                                        <p className="text-xl font-semibold">
                                            {bloqueo.motivo ?? 'Bloqueado'}
                                        </p>
                                        <p className="text-suave tabular-nums first-letter:uppercase">
                                            {bloqueo.cuando}
                                        </p>
                                    </div>
                                    <Form
                                        {...quitar.form(bloqueo.id)}
                                        options={{ preserveScroll: 'errors' }}
                                    >
                                        {({ processing }) => (
                                            <Boton
                                                variante="velo"
                                                procesando={processing}
                                                aria-label={`Quitar bloqueo, ${bloqueo.cuando}`}
                                            >
                                                Quitar
                                            </Boton>
                                        )}
                                    </Form>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </MarcoAjustes>
    );
}
