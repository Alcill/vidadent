export type Servicio = { id: number; nombre: string };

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

export function partesDelDia(fecha: string) {
    const momento = new Date(`${fecha}T00:00:00Z`);
    const parte = (opciones: Intl.DateTimeFormatOptions) =>
        momento.toLocaleDateString('es', { ...opciones, timeZone: 'UTC' });

    return {
        numero: String(momento.getUTCDate()),
        semana: parte({ weekday: 'long' }),
        semanaCorta: parte({ weekday: 'short' }),
        mes: parte({ month: 'long' }),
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

export function duracion(minutos: number): string {
    const enteras = Math.floor(minutos / 60);
    const resto = minutos % 60;

    return [enteras && `${enteras} h`, resto && `${resto} min`]
        .filter(Boolean)
        .join(' ');
}

export function telefonoLegible(telefono: string): string {
    return telefono.replace(/^\+591(\d{8})$/, '$1');
}
