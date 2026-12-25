import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { pedir, Rechazo } from '@/lib/pedir';
import { guardar } from '@/routes/servicios';

export type Servicio = {
    id: number;
    nombre: string;
    duracion_minutos: number;
    precio: string | null;
    activo: boolean;
};

type Pendiente = { minutos: number; reloj: number };

const ESPERA = 600;
const SIN_RED = 'No se guardó. Revisa la conexión.';

/**
 * Varios toques son un solo guardado.
 */
export function useDuraciones(servicios: Servicio[]) {
    const [elegidas, setElegidas] = useState<Record<number, number>>({});
    const [fallos, setFallos] = useState<Record<number, string | undefined>>(
        {},
    );
    const pendientes = useRef(new Map<number, Pendiente>());
    const lista = useRef(servicios);

    useEffect(() => {
        lista.current = servicios;
    }, [servicios]);

    const enviar = (id: number, minutos: number) => {
        const servicio = lista.current.find((s) => s.id === id);

        if (!servicio) {
            return Promise.resolve();
        }

        return pedir<null>(guardar.url(id), {
            metodo: 'PUT',
            datos: {
                nombre: servicio.nombre,
                precio: servicio.precio,
                duracion_minutos: minutos,
            },
        });
    };

    const olvidar = (id: number, minutos: number) =>
        setElegidas(({ [id]: actual, ...resto }) =>
            actual === undefined || actual === minutos
                ? resto
                : { ...resto, [id]: actual },
        );

    const guardarAhora = async (id: number, minutos: number) => {
        pendientes.current.delete(id);

        try {
            await enviar(id, minutos);
            router.replaceProp('servicios', (actuales: unknown) =>
                (actuales as Servicio[]).map((s) =>
                    s.id === id ? { ...s, duracion_minutos: minutos } : s,
                ),
            );
        } catch (e) {
            setFallos((otros) => ({
                ...otros,
                [id]: e instanceof Rechazo ? e.message : SIN_RED,
            }));
        }

        olvidar(id, minutos);
    };

    // Al salir no se pierde
    useEffect(() => {
        const cola = pendientes.current;

        return () => {
            for (const [id, { minutos, reloj }] of cola) {
                window.clearTimeout(reloj);
                enviar(id, minutos).catch(() => undefined);
            }

            cola.clear();
        };
    }, []);

    return {
        minutosDe: ({ id, duracion_minutos }: Servicio) =>
            elegidas[id] ?? duracion_minutos,
        falloDe: (id: number) => fallos[id],
        cambiar: (id: number, minutos: number) => {
            window.clearTimeout(pendientes.current.get(id)?.reloj);
            setElegidas((otras) => ({ ...otras, [id]: minutos }));
            setFallos((otros) => ({ ...otros, [id]: undefined }));
            pendientes.current.set(id, {
                minutos,
                reloj: window.setTimeout(
                    () => guardarAhora(id, minutos),
                    ESPERA,
                ),
            });
        },
    };
}
