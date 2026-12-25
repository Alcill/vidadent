import { sumarDias } from '@/lib/calendario';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';

export type Estado = 'reservada' | 'atendida' | 'cancelada' | 'no_asistio';

export type CitaDelDia = {
    id: number;
    paciente: string;
    servicio: string;
    estado: Estado;
    inicio: number;
    fin: number;
    porResolver: boolean;
};

export type CitaConDia = Omit<CitaDelDia, 'porResolver'> & { dia: string };

export type CitaAbierta = CitaConDia & {
    telefono: string;
    reservadaPor: string;
    whatsapp: string;
    sePuedeCambiar: boolean;
    sePuedeMarcar: boolean;
    historial: { id: number; frase: string; cuando: string }[];
};

export type Tramo = { inicio: number; fin: number };

export type Bloqueo = Tramo & { id: number; motivo: string | null };

export type Dia = {
    fecha: string;
    tramos: Tramo[];
    bloqueos: Bloqueo[];
    citas: CitaDelDia[];
    canceladas: CitaDelDia[];
};

export type Ahora = { fecha: string; minuto: number };

export type Lista = { total: number; citas: CitaConDia[] };

export type Avisar = {
    cambio: 'movida' | 'cancelada';
    correo: boolean;
    tieneCorreo: boolean;
    whatsapp: string;
};

export type Ficha = { id: number; nombre: string; telefono: string };

export type Parte =
    | (Tramo & { tipo: 'cita'; cita: CitaDelDia })
    | (Tramo & { tipo: 'libre' })
    | (Tramo & { tipo: 'descanso' })
    | (Tramo & { tipo: 'bloqueo'; motivo: string | null });

export const estados: Record<Estado, string> = {
    reservada: 'Reservada',
    atendida: 'Ya vino',
    cancelada: 'Cancelada',
    no_asistio: 'No vino',
};

const PASO = 30;

export function hora(minuto: number): string {
    const horas = String(Math.floor(minuto / 60)).padStart(2, '0');

    return `${horas}:${String(minuto % 60).padStart(2, '0')}`;
}

export function rangoDe(dias: Dia[]): Tramo | null {
    const partes = dias.flatMap(({ tramos, citas }) => [...tramos, ...citas]);

    return partes.length === 0
        ? null
        : {
              inicio: Math.min(...partes.map((parte) => parte.inicio)),
              fin: Math.max(...partes.map((parte) => parte.fin)),
          };
}

const contiene = (tramo: Tramo, minuto: number): boolean =>
    tramo.inicio <= minuto && minuto < tramo.fin;

export function partesDe(dia: Dia, rango: Tramo): Parte[] {
    const cortes = new Set([rango.inicio, rango.fin]);

    for (const { inicio, fin } of [
        ...dia.tramos,
        ...dia.bloqueos,
        ...dia.citas,
    ]) {
        cortes.add(inicio).add(fin);
    }

    for (
        let minuto = Math.ceil(rango.inicio / PASO) * PASO;
        minuto < rango.fin;
        minuto += PASO
    ) {
        cortes.add(minuto);
    }

    const orden = [...cortes]
        .filter((minuto) => minuto >= rango.inicio && minuto <= rango.fin)
        .toSorted((a, b) => a - b);
    const partes: Parte[] = [];

    for (let i = 0; i < orden.length - 1; i++) {
        const tramo = { inicio: orden[i], fin: orden[i + 1] };
        const cita = dia.citas.find((c) => contiene(c, tramo.inicio));
        const bloqueo = dia.bloqueos.find((b) => contiene(b, tramo.inicio));
        const anterior = partes.at(-1);

        if (cita) {
            if (anterior?.tipo !== 'cita' || anterior.cita.id !== cita.id) {
                partes.push({
                    tipo: 'cita',
                    inicio: cita.inicio,
                    fin: cita.fin,
                    cita,
                });
            }
        } else if (bloqueo) {
            if (
                anterior?.tipo === 'bloqueo' &&
                anterior.motivo === bloqueo.motivo
            ) {
                anterior.fin = tramo.fin;
            } else {
                partes.push({
                    ...tramo,
                    tipo: 'bloqueo',
                    motivo: bloqueo.motivo,
                });
            }
        } else if (dia.tramos.some((t) => contiene(t, tramo.inicio))) {
            partes.push({ ...tramo, tipo: 'libre' });
        } else if (anterior?.tipo === 'descanso') {
            anterior.fin = tramo.fin;
        } else {
            partes.push({ ...tramo, tipo: 'descanso' });
        }
    }

    return partes;
}

export function cierreDe(dia: Dia): 'sin-horario' | 'bloqueado' | null {
    if (dia.tramos.length === 0) {
        return 'sin-horario';
    }

    const rango = {
        inicio: dia.tramos[0].inicio,
        fin: dia.tramos[dia.tramos.length - 1].fin,
    };

    return partesDe({ ...dia, citas: [] }, rango).some(
        ({ tipo }) => tipo === 'libre',
    )
        ? null
        : 'bloqueado';
}

export function nombreDelDia(fecha: string, hoy: string): string {
    if (fecha === hoy) {
        return 'hoy';
    }

    if (fecha === sumarDias(hoy, 1)) {
        return 'mañana';
    }

    return diaLargo(fecha);
}

export function diaCorto(fecha: string, hoy: string): string {
    if (fecha === hoy || fecha === sumarDias(hoy, 1)) {
        return mayuscula(nombreDelDia(fecha, hoy));
    }

    const { semanaCorta, numero, mesCorto } = partesDelDia(fecha);

    return `${mayuscula(semanaCorta)} ${numero} ${mesCorto}`;
}

export function estadoDe(
    cita: { estado: Estado; porResolver?: boolean },
    paso: boolean,
): string {
    if (cita.porResolver) {
        return 'Por resolver';
    }

    return paso && cita.estado === 'reservada'
        ? 'Falta marcar'
        : estados[cita.estado];
}

export function horasLibres(dia: Dia, desde: number): number[] {
    const rango = rangoDe([dia]);

    return rango
        ? partesDe(dia, rango)
              .filter(
                  ({ tipo, inicio, fin }) =>
                      tipo === 'libre' &&
                      inicio >= desde &&
                      fin - inicio >= PASO,
              )
              .map(({ inicio }) => inicio)
        : [];
}
