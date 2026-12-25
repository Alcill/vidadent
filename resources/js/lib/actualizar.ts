import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const CADA = 30_000;

/**
 * Trae lo nuevo y conserva la elegida.
 */
export function useActualizar(only: string[], cita?: number): boolean {
    const [sinConexion, setSinConexion] = useState(false);
    const claves = only.join();
    const elegida = useRef(cita);

    useEffect(() => {
        elegida.current = cita;
    }, [cita]);

    useEffect(() => {
        let cancelar: (() => void) | null = null;

        const pedir = () => {
            if (document.hidden || cancelar) {
                return;
            }

            const fallar = () => {
                setSinConexion(true);

                return false;
            };

            router.reload({
                only: claves.split(','),
                data: elegida.current ? { cita: elegida.current } : {},
                preserveUrl: true,
                showProgress: false,
                onCancelToken: (pedido) => {
                    cancelar = () => pedido.cancel();
                },
                onSuccess: () => setSinConexion(false),
                onHttpException: fallar,
                onNetworkError: fallar,
                onFinish: () => {
                    cancelar = null;
                },
            });
        };

        const reloj = window.setInterval(pedir, CADA);
        const soltar = router.on('start', ({ detail: { visit } }) => {
            if (!visit.async) {
                cancelar?.();
            }
        });

        document.addEventListener('visibilitychange', pedir);
        window.addEventListener('focus', pedir);
        window.addEventListener('online', pedir);

        return () => {
            window.clearInterval(reloj);
            soltar();
            document.removeEventListener('visibilitychange', pedir);
            window.removeEventListener('focus', pedir);
            window.removeEventListener('online', pedir);
            cancelar?.();
        };
    }, [claves]);

    return sinConexion;
}
