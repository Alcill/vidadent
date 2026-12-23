import { expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';

const correo = 'http://correo:8025/api/v1';

export async function textoDelCorreo(
    request: APIRequestContext,
    email: string,
    asunto: string,
): Promise<string> {
    const consulta = encodeURIComponent(`to:"${email}" subject:"${asunto}"`);
    let id = '';

    await expect
        .poll(async () => {
            const respuesta = await request.get(
                `${correo}/search?query=${consulta}`,
            );
            const { messages } = (await respuesta.json()) as {
                messages: { ID: string }[];
            };
            id = messages[0]?.ID ?? '';

            return id;
        })
        .not.toBe('');

    const mensaje = await request.get(`${correo}/message/${id}`);

    return ((await mensaje.json()) as { Text: string }).Text;
}
