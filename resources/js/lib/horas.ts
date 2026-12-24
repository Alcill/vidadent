export const horas = Array.from({ length: 48 }, (_, i) => {
    const hora = String(Math.floor(i / 2)).padStart(2, '0');

    return `${hora}:${i % 2 === 0 ? '00' : '30'}`;
});
