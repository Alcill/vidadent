const UNIONES = ['de', 'del', 'la', 'las', 'los', 'y'];

const partir = (nombre: string) => nombre.trim().split(/\s+/);

/**
 * Con dos nombres, el apellido es tercero.
 */
function apellidoDe(nombre: string): string {
    const partes = partir(nombre).filter(
        (parte) => !UNIONES.includes(parte.toLowerCase()),
    );

    return partes[partes.length >= 4 ? 2 : 1] ?? '';
}

export function dePila(nombre: string): string {
    return partir(nombre)[0];
}

/**
 * Nombre e inicial, o más si se repiten.
 */
export function nombresCortos(nombres: string[]): Map<string, string> {
    const distintos = [...new Set(nombres)];
    const corto = (nombre: string, letras: number) =>
        `${dePila(nombre)} ${apellidoDe(nombre).slice(0, letras)}`.trim();

    return new Map(
        distintos.map((nombre) => {
            const largo = apellidoDe(nombre).length;
            let letras = 1;

            while (
                letras < largo &&
                distintos.some(
                    (otro) =>
                        otro !== nombre &&
                        corto(otro, letras) === corto(nombre, letras),
                )
            ) {
                letras++;
            }

            return [nombre, corto(nombre, letras)];
        }),
    );
}
