import { hora } from '@/lib/agenda';

export type TramoGuardado = { dia: number; desde: string; hasta: string };

export type Horas = { desde: number; hasta: number };

export type Lado = keyof Horas;

export const MEDIA = 30;
export const ULTIMA_HORA = 24 * 60 - MEDIA;

const LARGO = 4 * 60;
const MANANA = { desde: 8 * 60, hasta: 12 * 60 };

function minutosDe(texto: string): number {
    const [horas, minutos] = texto.split(':').map(Number);

    return horas * 60 + minutos;
}

const ajustar = (minuto: number, min: number, max: number) =>
    Math.max(min, Math.min(Math.round(minuto / MEDIA) * MEDIA, max));

export function separar(tramos: TramoGuardado[]): Horas[][] {
    return Array.from({ length: 7 }, (_, i) =>
        tramos
            .filter(({ dia }) => dia === i + 1)
            .map(({ desde, hasta }) => ({
                desde: minutosDe(desde),
                hasta: minutosDe(hasta),
            }))
            .toSorted((a, b) => a.desde - b.desde),
    );
}

export function juntar(dias: Horas[][]): TramoGuardado[] {
    return dias.flatMap((tramos, i) =>
        tramos.map(({ desde, hasta }) => ({
            dia: i + 1,
            desde: hora(desde),
            hasta: hora(hasta),
        })),
    );
}

/**
 * Hasta dónde llega sin tocar otro.
 */
export function limites(tramos: Horas[], i: number, lado: Lado) {
    return lado === 'desde'
        ? { min: tramos[i - 1]?.hasta ?? 0, max: tramos[i].hasta - MEDIA }
        : {
              min: tramos[i].desde + MEDIA,
              max: tramos[i + 1]?.desde ?? ULTIMA_HORA,
          };
}

export function mover(
    tramos: Horas[],
    i: number,
    lado: Lado,
    minuto: number,
): Horas[] {
    const { min, max } = limites(tramos, i, lado);

    return tramos.map((tramo, j) =>
        j === i ? { ...tramo, [lado]: ajustar(minuto, min, max) } : tramo,
    );
}

export function agregarEn(tramos: Horas[], minuto: number): Horas[] {
    const min = tramos.findLast(({ hasta }) => hasta <= minuto)?.hasta ?? 0;
    const max =
        tramos.find(({ desde }) => desde > minuto)?.desde ?? ULTIMA_HORA;
    const ocupado = tramos.some((t) => t.desde <= minuto && minuto < t.hasta);

    if (ocupado || max - min < MEDIA) {
        return tramos;
    }

    const desde = Math.min(
        Math.max(Math.floor(minuto / MEDIA) * MEDIA, min),
        max - MEDIA,
    );

    return [...tramos, { desde, hasta: Math.min(desde + LARGO, max) }].toSorted(
        (a, b) => a.desde - b.desde,
    );
}

export function agregarAlFinal(tramos: Horas[]): Horas[] {
    const ultimo = tramos.at(-1);

    if (!ultimo) {
        return [MANANA];
    }

    const conPausa = Math.min(ultimo.hasta + 2 * 60, ULTIMA_HORA - MEDIA);
    const despues = agregarEn(tramos, Math.max(conPausa, ultimo.hasta));

    return despues === tramos
        ? agregarEn(tramos, Math.max(0, tramos[0].desde - LARGO))
        : despues;
}

/**
 * El horario del día abierto más cercano.
 */
export function masCercano(dias: Horas[][], dia: number): Horas[] {
    const [cerca] = dias
        .map((tramos, i) => ({ tramos, lejos: Math.abs(i - dia) }))
        .filter(({ tramos }) => tramos.length > 0)
        .toSorted((a, b) => a.lejos - b.lejos);

    return cerca?.tramos ?? [MANANA];
}

/**
 * Dos horas antes y una después.
 */
export function escalaDelHorario(dias: Horas[][]): Horas {
    const todos = dias.flat();

    if (todos.length === 0) {
        return { desde: 6 * 60, hasta: 21 * 60 };
    }

    return {
        desde: Math.max(0, Math.min(...todos.map((t) => t.desde)) - 2 * 60),
        hasta: Math.min(24 * 60, Math.max(...todos.map((t) => t.hasta)) + 60),
    };
}
