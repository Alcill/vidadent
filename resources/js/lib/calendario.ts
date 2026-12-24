export type Cerrados = {
    semana: number[];
    rangos: { desde: string; hasta: string }[];
};

export const PRIMERA = '2020-01-01';
export const ULTIMA = '2099-12-31';

/**
 * Días que avanza cada flecha.
 */
export const saltos: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
};

const enUtc = (fecha: string) => new Date(`${fecha}T00:00:00Z`);
const texto = (momento: Date) => momento.toISOString().slice(0, 10);

export function sumarDias(fecha: string, dias: number): string {
    const momento = enUtc(fecha);
    momento.setUTCDate(momento.getUTCDate() + dias);

    return texto(momento);
}

/**
 * Del 31 pasa al último día.
 */
export function sumarMeses(fecha: string, meses: number): string {
    const momento = enUtc(fecha);
    const dia = momento.getUTCDate();
    momento.setUTCDate(1);
    momento.setUTCMonth(momento.getUTCMonth() + meses);
    const ultimo = new Date(
        Date.UTC(momento.getUTCFullYear(), momento.getUTCMonth() + 1, 0),
    ).getUTCDate();
    momento.setUTCDate(Math.min(dia, ultimo));

    return texto(momento);
}

export function diaDeLaSemana(fecha: string): number {
    return enUtc(fecha).getUTCDay() || 7;
}

export function diasDelMes(fecha: string): string[] {
    const mes = fecha.slice(0, 7);

    return Array.from({ length: 31 }, (_, i) =>
        sumarDias(`${mes}-01`, i),
    ).filter((dia) => dia.startsWith(mes));
}

export function acotar(fecha: string, min: string, max: string): string {
    return fecha < min ? min : fecha > max ? max : fecha;
}

export function estaCerrado(
    fecha: string,
    { semana, rangos }: Cerrados,
): boolean {
    return (
        semana.includes(diaDeLaSemana(fecha)) ||
        rangos.some(({ desde, hasta }) => desde <= fecha && fecha <= hasta)
    );
}

export function esFecha(valor: string): boolean {
    return (
        /^20\d\d-\d\d-\d\d$/.test(valor) &&
        !Number.isNaN(enUtc(valor).getTime()) &&
        texto(enUtc(valor)) === valor
    );
}

/**
 * Entiende 25/12/2026, 25-12-26 y 25122026.
 */
export function leerFecha(escrito: string): string | null {
    const limpio = escrito.trim();

    if (esFecha(limpio)) {
        return limpio;
    }

    const partes =
        /^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4}|\d{2})$/.exec(limpio) ??
        /^(\d{2})(\d{2})(\d{4})$/.exec(limpio);

    if (!partes) {
        return null;
    }

    const [, dia, mes, ano] = partes;
    const fecha = `${ano.padStart(4, '20')}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;

    return esFecha(fecha) ? fecha : null;
}

export function escribirFecha(valor: string): string {
    return esFecha(valor) ? valor.split('-').toReversed().join('/') : valor;
}
