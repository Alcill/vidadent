import { useEffect, useState } from 'react';

/**
 * Cuenta regresiva en segundos.
 */
export function useCuenta(segundos: number, clave?: number): number {
    const [quedan, setQuedan] = useState(segundos);

    useEffect(() => {
        const fin = Date.now() + segundos * 1000;
        const medir = () =>
            setQuedan(Math.max(0, Math.ceil((fin - Date.now()) / 1000)));

        medir();
        const reloj = window.setInterval(medir, 500);

        return () => window.clearInterval(reloj);
    }, [segundos, clave]);

    return quedan;
}
