export async function pedir<T>(
    url: string,
    { signal, datos }: { signal?: AbortSignal; datos?: object } = {},
): Promise<T> {
    const clave = /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1] ?? '';
    const respuesta = await fetch(url, {
        method: datos ? 'POST' : 'GET',
        signal,
        cache: 'no-store',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': decodeURIComponent(clave),
        },
        body: datos && JSON.stringify(datos),
    });

    if (!respuesta.ok) {
        throw new Error(String(respuesta.status));
    }

    return (await respuesta.json()) as T;
}
