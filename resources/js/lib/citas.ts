import { reservar } from '@/routes';

export type Servicio = {
    id: number;
    nombre: string;
    duracion: number;
    precio: string | null;
};

export type Contacto = {
    telefono: string | null;
    whatsapp: string | null;
    direccion: string | null;
};

export type Cita = {
    id: number;
    servicio: string;
    duracion: number;
    paciente: string;
    dia: string;
    hora: string;
    estado: 'reservada' | 'atendida' | 'cancelada' | 'no_asistio';
    sePuedeCancelar: boolean;
    yaPaso: boolean;
};

export type Eleccion = {
    servicio?: number | null;
    dia?: string | null;
    hora?: string | null;
    mes?: string | null;
    paso?: 'datos' | 'codigo';
};

export function urlReserva(eleccion: Eleccion): string {
    return reservar.url({
        query: Object.fromEntries(
            Object.entries(eleccion).filter(([, valor]) => valor),
        ),
    });
}

export function precio(valor: string): string {
    const numero = Number(valor);

    return `Bs ${numero.toLocaleString('es-BO', {
        minimumFractionDigits: Number.isInteger(numero) ? 0 : 2,
        useGrouping: true,
    })}`;
}

export function partesDelDia(fecha: string) {
    const momento = new Date(`${fecha}T00:00:00Z`);
    const parte = (opciones: Intl.DateTimeFormatOptions) =>
        momento.toLocaleDateString('es', { ...opciones, timeZone: 'UTC' });

    return {
        numero: String(momento.getUTCDate()),
        semana: parte({ weekday: 'long' }),
        semanaCorta: parte({ weekday: 'short' }),
        mes: parte({ month: 'long' }),
        mesCorto: parte({ month: 'short' }),
        ano: String(momento.getUTCFullYear()),
    };
}

export function diaLargo(fecha: string): string {
    const { semana, numero, mes } = partesDelDia(fecha);

    return `${semana} ${numero} de ${mes}`;
}

export function mayuscula(texto: string): string {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}
