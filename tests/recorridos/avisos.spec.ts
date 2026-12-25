import { expect, test } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';
import { artisan, celularNuevo, ingresar, llenarDatos } from './apoyo';
import { textoDelCorreo } from './correos';

const correo = 'http://correo:8025/api/v1';

test.beforeAll(() => {
    artisan('cache:clear');
    artisan(
        'tinker',
        "--execute=require base_path('tests/recorridos/preparar-avisos.php');",
    );
});

async function entrarComoAdministrador(page: Page) {
    await ingresar(page, 'administrador@example.com', 'password');
    await page.getByRole('button', { name: /respaldo/i }).click();
    await page.getByLabel('Código de respaldo').fill('codigo-de-prueba');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('heading', { name: 'Sistema' })).toBeVisible();
}

async function htmlDelCorreo(
    request: APIRequestContext,
    para: string,
    asunto: string,
): Promise<string> {
    await textoDelCorreo(request, para, asunto);
    const consulta = encodeURIComponent(`to:"${para}" subject:"${asunto}"`);
    const { messages } = (await (
        await request.get(`${correo}/search?query=${consulta}`)
    ).json()) as { messages: { ID: string }[] };
    const mensaje = await request.get(`${correo}/message/${messages[0].ID}`);

    return ((await mensaje.json()) as { HTML: string }).HTML;
}

test('el administrador reenvía la lista y llega con sus WhatsApp', async ({
    page,
    request,
}) => {
    await entrarComoAdministrador(page);
    await expect(page.getByText('av•••••@example.com')).toBeVisible();
    await expect(page.getByText('Todavía no salió ninguna')).toBeVisible();
    await expect(page.getByText('Ninguno todavía')).toBeVisible();

    await page.getByRole('button', { name: /Reenviar la lista/ }).click();
    const reenvio = page.getByRole('region', { name: 'Último reenvío' });
    await expect(reenvio).toContainText('Enviada hoy');
    await expect(reenvio).toContainText(/\d\d:\d\d/);
    await expect(page.getByRole('button', { name: /Enviada/ })).toBeDisabled();
    await expect(page.getByText(/^Puedes repetir en/)).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Paciente Lista');

    const html = await htmlDelCorreo(
        request,
        'avisos@example.com',
        'Hoy tienes',
    );
    const vista = await page.context().newPage();
    await vista.setContent(html);
    const enlace = await vista
        .locator('tr', { hasText: 'Paciente Lista' })
        .last()
        .getByRole('link', { name: 'WhatsApp' })
        .getAttribute('href');
    const whatsapp = new URL(enlace!);
    expect(whatsapp.origin + whatsapp.pathname).toBe(
        'https://wa.me/59100000055',
    );
    expect(whatsapp.searchParams.get('text')).toMatch(
        /^Hola, Paciente\. Te recordamos tu cita de hoy a las \d\d:\d\d en el consultorio Vidadent\.$/,
    );
});

test('el odontólogo cambia el correo y recibe la reserva', async ({
    page,
    browser,
    request,
}) => {
    const nuevo = `nuevo-${Date.now()}@example.com`;
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();
    await page.goto('/mi-cuenta');
    const interruptor = page.getByRole('switch');
    await expect(interruptor).toBeChecked();
    await interruptor.click();
    await expect(interruptor).not.toBeChecked();
    await interruptor.click();
    await expect(interruptor).toBeChecked();

    await page
        .getByRole('button', { name: 'Cambiar, avisos por correo' })
        .click();
    await page.getByLabel('Llegan a').fill(nuevo);
    await page
        .getByLabel('Contraseña actual', { exact: true })
        .fill('password');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Falta confirmar nuevo-')).toBeVisible();

    const texto = await textoDelCorreo(request, nuevo, 'Confirma el correo');
    await page.goto(
        texto.match(/http:\/\/localhost:8100\/mi-cuenta\/avisos[^\s)]+/)![0],
    );
    await expect(
        page.getByRole('listitem').filter({ hasText: 'Avisos por correo' }),
    ).toContainText(nuevo);
    await expect(page.getByText('Falta confirmar nuevo-')).toBeHidden();

    const paciente = await (await browser.newContext()).newPage();
    await paciente.goto('/reservar');
    await paciente.locator('a.dia').last().click();
    await paciente
        .getByRole('link', { name: 'Continuar', exact: true })
        .click();
    await llenarDatos(paciente, 'Paciente Avisado', celularNuevo());
    expect(await textoDelCorreo(request, nuevo, 'Nueva cita')).toContain(
        'Paciente Avisado',
    );
});
