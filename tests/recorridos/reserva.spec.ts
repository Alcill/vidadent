import { expect, test } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';

const correo = 'http://correo:8025/api/v1';

async function textoDelCorreo(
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

async function elegir(page: Page, servicio: RegExp): Promise<void> {
    await page.getByRole('link', { name: servicio }).click();
    await expect(
        page.getByRole('heading', { name: 'Elige el día' }),
    ).toBeVisible();
    await page.locator('[data-dia]').last().click();
    await expect(
        page.getByRole('heading', { name: 'Elige la hora' }),
    ).toBeVisible();
    await page
        .getByRole('region', { name: 'Mañana' })
        .getByRole('link')
        .first()
        .click();
}

async function cancelar(page: Page): Promise<void> {
    await page.getByRole('button', { name: 'Cancelar cita' }).click();
    await expect(page.getByText('¿Cancelar esta cita?')).toBeVisible();
    await page.getByRole('button', { name: 'Sí, cancelar' }).click();
    const aviso = page.getByRole('status');
    await expect(aviso).toContainText('Cancelamos tu cita.');
    await expect(aviso).toHaveCSS('color', 'rgb(14, 42, 51)');
}

test('reservar sin cuenta con el código del correo', async ({
    page,
    request,
}) => {
    const email = `reserva-${Date.now()}@example.com`;

    await page.goto('/');
    await page.getByRole('link', { name: 'Agendar una cita' }).first().click();
    await elegir(page, /Limpieza/);

    await expect(
        page.getByRole('heading', { name: 'Tus datos' }),
    ).toBeVisible();
    await page.reload();
    await page.getByLabel('Nombre completo').fill('Persona de Prueba');
    await page.getByLabel('Teléfono').fill('00000000');
    await page.getByLabel('Correo').fill(email);
    await page.getByRole('button', { name: 'Enviar código' }).click();

    await expect(
        page.getByRole('heading', { name: 'Escribe el código' }),
    ).toBeVisible();
    await expect(page.getByText(/Puedes pedir otro en \d+ s/)).toBeVisible();
    expect(decodeURIComponent(page.url())).not.toContain(email);

    const texto = await textoDelCorreo(
        request,
        email,
        'Tu código para reservar',
    );
    await page
        .getByLabel('Código de 6 números')
        .pressSequentially(texto.match(/\b\d{6}\b/)![0]);

    await expect(
        page.getByRole('heading', { name: 'Tu cita está reservada' }),
    ).toBeVisible();

    const aviso = await textoDelCorreo(
        request,
        email,
        'Tu cita está reservada',
    );
    await page.goto(aviso.match(/http:\/\/localhost:8100\/cita\/[^\s)]+/)![0]);
    await expect(page.getByText('Limpieza')).toBeVisible();
    await cancelar(page);
    await textoDelCorreo(request, email, 'Cancelamos tu cita');
});

test('crear la cuenta al terminar y encontrar ahí la cita', async ({
    page,
    request,
}) => {
    const email = `cuenta-${Date.now()}@example.com`;

    await page.goto('/reservar');
    await elegir(page, /Consulta/);
    await page.getByLabel('Nombre completo').fill('Persona de Prueba');
    await page.getByLabel('Teléfono').fill('00000000');
    await page.getByLabel('Correo').fill(email);
    await page.getByRole('button', { name: 'Enviar código' }).click();
    const texto = await textoDelCorreo(
        request,
        email,
        'Tu código para reservar',
    );
    await page
        .getByLabel('Código de 6 números')
        .pressSequentially(texto.match(/\b\d{6}\b/)![0]);

    await page
        .getByLabel('Contraseña', { exact: true })
        .fill('clave-de-prueba');
    await page.getByLabel('Repite la contraseña').fill('clave-de-prueba');
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
    await expect(
        page.getByRole('heading', { name: 'Revisa tu correo' }),
    ).toBeVisible();

    const verificar = await textoDelCorreo(
        request,
        email,
        'Verifica tu correo',
    );
    await page.goto(
        verificar.match(
            /http:\/\/localhost:8100\/verificar-correo\/[^\s)]+/,
        )![0],
    );
    await page.goto('/mis-citas');
    await expect(
        page.getByRole('region', { name: 'Próximas' }).getByText('Consulta'),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Agendar una cita' }).click();
    await elegir(page, /Limpieza/);
    await expect(
        page.getByRole('heading', { name: 'Confirma tu cita' }),
    ).toBeVisible();
    await expect(page.getByText('Paso 4 de 4')).toBeVisible();
    await page.getByRole('button', { name: 'Reservar cita' }).click();
    await expect(
        page.getByRole('heading', { name: 'Tu cita está reservada' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Ver mis citas' }).click();
    const proximas = page.getByRole('region', { name: 'Próximas' });
    await expect(proximas.getByRole('listitem')).toHaveCount(2);
    await proximas
        .getByRole('listitem')
        .first()
        .getByRole('button', { name: 'Cancelar cita' })
        .click();
    await page.getByRole('button', { name: 'Sí, cancelar' }).click();
    await expect(page.getByRole('status')).toContainText('Cancelamos tu cita.');
    await expect(proximas.getByRole('listitem')).toHaveCount(1);
});

test('atrás y adelante conservan lo elegido, y el teclado recorre los días', async ({
    page,
}) => {
    await page.goto('/reservar');
    await page.getByRole('link', { name: /Limpieza/ }).click();
    const dias = page.locator('[data-dia]');
    await dias.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(dias.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
        page.getByRole('heading', { name: 'Elige la hora' }),
    ).toBeFocused();

    await page.goBack();
    await expect(
        page.getByRole('heading', { name: 'Elige el día' }),
    ).toBeVisible();
    await page.goForward();
    await expect(
        page.getByRole('heading', { name: 'Elige la hora' }),
    ).toBeVisible();
    await page.reload();
    await expect(
        page.getByRole('heading', { name: 'Elige la hora' }),
    ).toBeVisible();
});
