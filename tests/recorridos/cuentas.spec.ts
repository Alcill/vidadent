import { expect, test } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';
import { celularNuevo } from './apoyo';
import { textoDelCorreo } from './correos';

async function enlaceDelCorreo(
    request: APIRequestContext,
    email: string,
    asunto: string,
): Promise<string> {
    const texto = await textoDelCorreo(request, email, asunto);

    return texto.match(
        /http:\/\/localhost:8100\/(verificar-correo|cambiar-contrasena)[^\s)]+/,
    )![0];
}

async function registrar(
    page: Page,
    request: APIRequestContext,
    email: string,
    clave: string,
): Promise<void> {
    await page.goto('/registro');
    await page.getByLabel('Nombre').fill('Persona de Prueba');
    await page.getByLabel('Correo').fill(email);
    await page.getByLabel('Celular').fill(celularNuevo());
    await page.getByLabel('Contraseña', { exact: true }).fill(clave);
    await page.getByLabel('Repite la contraseña').fill(clave);
    await expect(page.getByRole('checkbox')).not.toBeChecked();
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(
        page.getByRole('heading', { name: 'Revisa tu correo' }),
    ).toBeVisible();
    await page.goto(
        await enlaceDelCorreo(request, email, 'Verifica tu correo'),
    );
    await expect(
        page.getByRole('heading', { name: 'Mis citas' }),
    ).toBeVisible();
}

test('registro con correo hasta verificar', async ({ page, request }) => {
    await registrar(
        page,
        request,
        `registro-${Date.now()}@example.com`,
        'clave-de-prueba',
    );

    await expect(page).toHaveURL(/\/mis-citas/);
    await expect(page.getByText('No tienes citas.')).toBeVisible();
});

test('olvido de contraseña', async ({ page, request }) => {
    const email = `olvido-${Date.now()}@example.com`;
    await registrar(page, request, email, 'clave-anterior');
    await page.getByRole('link', { name: 'Mi cuenta' }).click();
    await page.getByRole('button', { name: 'Salir' }).click();
    await page.getByRole('link', { name: 'Mis citas' }).click();

    await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
    await expect(page).toHaveURL(/olvide-mi-contrasena/);
    await page.getByLabel('Correo').fill(email);
    await page.getByRole('button', { name: 'Enviarme un enlace' }).click();
    await expect(page.getByRole('status')).toContainText(
        'te llegará un enlace',
    );

    await page.goto(
        await enlaceDelCorreo(request, email, 'Cambia tu contraseña'),
    );
    await page.getByLabel('Contraseña nueva').fill('clave-nueva-1');
    await page.getByLabel('Repite la contraseña').fill('clave-nueva-1');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('heading', { name: 'Ingresar' })).toBeVisible();

    await page.getByLabel('Correo').fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-anterior');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    await page.getByLabel('Contraseña', { exact: true }).fill('clave-nueva-1');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(
        page.getByRole('heading', { name: 'Mis citas' }),
    ).toBeVisible();
});
