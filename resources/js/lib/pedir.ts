/**
 * El motivo se le muestra al usuario.
 */
export class Rechazo extends Error {}

export async function pedir<T>(
    url: string,
    {
        signal,
        datos,
        metodo = datos ? 'POST' : 'GET',
    }: { signal?: AbortSignal; datos?: object; metodo?: string } = {},
): Promise<T> {
    const clave = /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1] ?? '';
    const respuesta = await fetch(url, {
        method: metodo,
        signal,
        cache: 'no-store',
        keepalive: metodo !== 'GET',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': decodeURIComponent(clave),
        },
        body: datos && JSON.stringify(datos),
    });

    if (respuesta.status === 422) {
        throw new Rechazo(
            ((await respuesta.json()) as { message: string }).message,
        );
    }

    if (!respuesta.ok) {
        throw new Error(String(respuesta.status));
    }

    return (respuesta.status === 204 ? null : await respuesta.json()) as T;
}
