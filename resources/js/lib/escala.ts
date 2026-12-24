import type { Dia, Tramo } from '@/lib/agenda';
import { rangoDe } from '@/lib/agenda';

export type Escala = {
    rango: Tramo;
    activos: number;
    saltos: number;
    lugar: (tramo: Tramo) => { top: string; height: string };
};

/**
 * Junta las horas que nadie atiende.
 */
export function escalaDe(dias: Dia[]): Escala | null {
    const rango = rangoDe(dias);

    if (!rango) {
        return null;
    }

    const usados = dias
        .flatMap(({ tramos, citas }) => [...tramos, ...citas])
        .toSorted((a, b) => a.inicio - b.inicio);
    const descansos: Tramo[] = [];
    let fin = rango.inicio;

    for (const tramo of usados) {
        if (tramo.inicio - fin >= 60) {
            descansos.push({ inicio: fin, fin: tramo.inicio });
        }

        fin = Math.max(fin, tramo.fin);
    }

    const medir = (minuto: number): [number, number] => {
        let activos = minuto - rango.inicio;
        let saltos = 0;

        for (const { inicio, fin } of descansos) {
            const dentro = Math.min(Math.max(minuto - inicio, 0), fin - inicio);
            activos -= dentro;
            saltos += dentro / (fin - inicio);
        }

        return [activos, saltos];
    };

    const [activos, saltos] = medir(rango.fin);

    return {
        rango,
        activos,
        saltos,
        lugar: ({ inicio, fin }) => {
            const [arriba, antes] = medir(inicio);
            const [abajo, despues] = medir(fin);

            return {
                top: `calc(var(--minuto) * ${arriba} + var(--salto) * ${antes})`,
                height: `calc(var(--minuto) * ${abajo - arriba} + var(--salto) * ${despues - antes})`,
            };
        },
    };
}
