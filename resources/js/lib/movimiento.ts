import { useSyncExternalStore } from 'react';

const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');

function escuchar(avisar: () => void): () => void {
    consulta.addEventListener('change', avisar);

    return () => consulta.removeEventListener('change', avisar);
}

export function useMovimientoReducido(): boolean {
    return useSyncExternalStore(escuchar, () => consulta.matches);
}
