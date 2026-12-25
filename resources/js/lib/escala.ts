import type { Dia, Tramo } from '@/lib/agenda';
import { rangoDe } from '@/lib/agenda';

export type Lugar = { desde: number; largo: number };

export type Escala = {
    rango: Tramo;
    total: number;
    horas: number[];
    lugar: (tramo: Tramo) => Lugar;
};

const DESCANSO = 60;
const CORTE = 24;

/**
 * El descanso se dibuja corto.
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
        if (tramo.inicio - fin >= DESCANSO) {
            descansos.push({ inicio: fin, fin: tramo.inicio });
        }

        fin = Math.max(fin, tramo.fin);
    }

    const medir = (minuto: number): number =>
        descansos.reduce((suma, { inicio, fin: hasta }) => {
            const dentro = Math.min(
                Math.max(minuto - inicio, 0),
                hasta - inicio,
            );

            return suma - dentro + (dentro * CORTE) / (hasta - inicio);
        }, minuto - rango.inicio);

    const total = medir(rango.fin);
    const enPorciento = (minuto: number) => (medir(minuto) * 100) / total;
    const atiende = (minuto: number) =>
        usados.some((t) => t.inicio <= minuto && minuto < t.fin);
    const enteras = Array.from({ length: 24 }, (_, i) => i * 60);
    const arranques = usados
        .map(({ inicio }) => inicio)
        .filter((minuto) =>
            [rango.inicio, ...descansos.map((d) => d.fin)].includes(minuto),
        );

    return {
        rango,
        total,
        horas: [
            ...new Set([...enteras.filter(atiende), ...arranques]),
        ].toSorted((a, b) => a - b),
        lugar: ({ inicio, fin: hasta }) => ({
            desde: enPorciento(inicio),
            largo: enPorciento(hasta) - enPorciento(inicio),
        }),
    };
}
