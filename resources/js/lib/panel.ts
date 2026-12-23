import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import type { CitaConDia } from '@/lib/agenda';

let ultimo: string | null = null;

function direccion(actual: string, cambios: Record<string, string | null>) {
    const [ruta, consulta] = actual.split('?');
    const parametros = new URLSearchParams(consulta);

    for (const [clave, valor] of Object.entries(cambios)) {
        if (valor === null) {
            parametros.delete(clave);
        } else {
            parametros.set(clave, valor);
        }
    }

    return parametros.size > 0 ? `${ruta}?${parametros}` : ruta;
}

/**
 * Lo abierto vive en la dirección, atrás lo cierra.
 */
export function usePanel() {
    const { url } = usePage();
    const parametros = new URLSearchParams(url.split('?')[1]);
    const sobra = useRef(false);
    const cita = parametros.get('cita');
    const anotar = parametros.get('anotar');
    const abierto = cita !== null || anotar !== null;

    useEffect(() => {
        if (abierto || ultimo === null) {
            return;
        }

        const elemento = document.getElementById(ultimo);
        ultimo = null;
        elemento?.focus({ preventScroll: true });
    }, [abierto]);

    const recordar = (id: string) => {
        ultimo = document.activeElement?.id || id;
    };

    return {
        cita,
        anotar,
        abrirCita: ({ id, dia }: Pick<CitaConDia, 'id' | 'dia'>) => {
            recordar(`cita-${id}`);
            const mismoDia = parametros.get('dia') === dia;
            router.visit(direccion(url, { dia, cita: String(id) }), {
                ...(mismoDia ? { only: ['cita'] } : {}),
                replace: sobra.current,
                preserveState: true,
                preserveScroll: true,
            });
            sobra.current = false;
        },
        abrirAnotar: (hora: string) => {
            recordar('anotar');
            router[sobra.current ? 'replace' : 'push']({
                url: direccion(url, { anotar: hora }),
                preserveState: true,
                preserveScroll: true,
            });
            sobra.current = false;
        },
        cerrar: () => {
            sobra.current = true;
            router.replace({
                url: direccion(url, { cita: null, anotar: null }),
                props: (props) => ({ ...props, cita: null, avisar: null }),
                preserveState: true,
                preserveScroll: true,
            });
        },
    };
}
