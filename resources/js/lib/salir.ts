import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

type Navegador = { currentEntry: { index: number } | null };

const lugarEnHistorial = () =>
    (window as { navigation?: Navegador }).navigation?.currentEntry?.index;

let alRetroceder: ((e: PopStateEvent) => void) | null = null;

/**
 * Se registra antes que Inertia.
 */
export function vigilarRetroceso() {
    window.addEventListener('popstate', (e) => alRetroceder?.(e));
}

/**
 * Pregunta antes de perder los cambios.
 */
export function useSalirSinGuardar(hayCambios: boolean) {
    const [salida, setSalida] = useState<(() => void) | null>(null);
    const libre = useRef(false);

    useEffect(() => {
        if (!hayCambios) {
            return;
        }

        const lugar = lugarEnHistorial();
        let volviendo = false;

        const cerrar = (e: BeforeUnloadEvent) => {
            if (!libre.current) {
                e.preventDefault();
            }
        };

        const retroceder = (e: PopStateEvent) => {
            const ahora = lugarEnHistorial();

            if (libre.current || lugar === undefined || ahora === undefined) {
                return;
            }

            e.stopImmediatePropagation();

            if (volviendo) {
                volviendo = false;

                return;
            }

            const pasos = ahora - lugar;
            volviendo = true;
            window.history.go(-pasos);
            setSalida(() => () => window.history.go(pasos));
        };

        const soltar = router.on('before', ({ detail: { visit } }) => {
            const seQueda = visit.url.pathname === window.location.pathname;

            if (libre.current || visit.prefetch || seQueda) {
                return;
            }

            setSalida(() => () => router.visit(visit.url, visit));

            return false;
        });

        window.addEventListener('beforeunload', cerrar);
        alRetroceder = retroceder;

        return () => {
            soltar();
            window.removeEventListener('beforeunload', cerrar);
            alRetroceder = null;
        };
    }, [hayCambios]);

    return {
        pregunta: salida !== null,
        quedarse: () => setSalida(null),
        salir: () => {
            libre.current = true;
            setSalida(null);
            salida?.();
        },
    };
}
