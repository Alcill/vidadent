import { partesDelDia } from '@/lib/citas';

export type Bloqueo = {
    id: number;
    cuando: string;
    motivo: string | null;
    primero: string;
    ultimo: string;
    horas: [string, string] | null;
};

export type Rango = { primero: string; ultimo: string };

export const cubre = ({ primero, ultimo }: Rango, fecha: string) =>
    primero <= fecha && fecha <= ultimo;

/**
 * 1 al 5 ene, o 30 dic al 2 ene.
 */
export function rangoCorto({ primero, ultimo }: Rango, hoy: string): string {
    const a = partesDelDia(primero);
    const b = partesDelDia(ultimo);
    const lejos =
        Number(b.ano) > Number(hoy.slice(0, 4)) + 1 ? ` ${b.ano}` : '';

    if (primero === ultimo) {
        const semana = b.semanaCorta;

        return `${semana[0].toUpperCase()}${semana.slice(1)} ${b.numero} ${b.mesCorto}${lejos}`;
    }

    const desde =
        a.mes === b.mes && a.ano === b.ano
            ? a.numero
            : `${a.numero} ${a.mesCorto}`;

    return `${desde} al ${b.numero} ${b.mesCorto}${lejos}`;
}
