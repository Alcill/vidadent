export const horas = Array.from({ length: 48 }, (_, i) => {
    const hora = String(Math.floor(i / 2)).padStart(2, '0');

    return `${hora}:${i % 2 === 0 ? '00' : '30'}`;
});

export function duracion(minutos: number): string {
    const enteras = Math.floor(minutos / 60);
    const resto = minutos % 60;

    return [enteras && `${enteras} h`, resto && `${resto} min`]
        .filter(Boolean)
        .join(' ');
}

export function fechaLarga(fecha: string): string | undefined {
    const momento = new Date(`${fecha}T00:00:00Z`);

    if (Number.isNaN(momento.getTime())) {
        return undefined;
    }

    return momento.toLocaleDateString('es-BO', {
        dateStyle: 'full',
        timeZone: 'UTC',
    });
}
