import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { artisan, ingresar, reiniciarLimites } from './apoyo';

const cuenta = (correo: string, estados: string) =>
    artisan(
        'tinker',
        `--execute=App\\Models\\User::where('email', '${correo}')->exists() || App\\Models\\User::factory()${estados}->create(['name' => 'Persona de Prueba', 'email' => '${correo}']);`,
    );

test.beforeAll(() => {
    reiniciarLimites();
    cuenta('conclave@example.com', '->paciente()');
});

test.beforeEach(({ page }) =>
    page.setViewportSize({ width: 1440, height: 900 }),
);

const fila = (page: Page, titulo: string) =>
    page.getByRole('listitem').filter({
        has: page.getByRole('heading', { name: titulo, exact: true }),
    });

test('el paciente cambia sus datos de a uno', async ({ page }) => {
    await ingresar(page, 'conclave@example.com', 'password');
    await expect(page).not.toHaveURL(/ingresar/);
    await page.goto('/mi-cuenta');

    await page.getByRole('button', { name: 'Cambiar, nombre' }).click();
    await page.getByLabel('Nombre').fill('');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByLabel('Nombre').fill('Nombre Cambiado');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(fila(page, 'Nombre')).toContainText('Nombre Cambiado');
    await expect(
        page.getByRole('button', { name: 'Cambiar, nombre' }),
    ).toBeFocused();

    await page.getByRole('button', { name: 'Cambiar, celular' }).click();
    await expect(page.getByRole('button', { name: 'Guardar' })).toHaveCount(1);
    await page.getByLabel('Celular').fill('00000077');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(fila(page, 'Celular')).toContainText('77');

    const mensajes = page.getByRole('switch');
    const antes = await mensajes.isChecked();
    await mensajes.click();
    await expect(mensajes).toBeChecked({ checked: !antes });
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expect(mensajes).toBeChecked({ checked: !antes });
    await expect(fila(page, 'Nombre')).toContainText('Nombre Cambiado');

    reiniciarLimites();
    await page.getByRole('button', { name: 'Cambiar, correo' }).click();
    await page.getByLabel('Correo nuevo').fill('otro-correo@example.com');
    await page.getByLabel('Contraseña actual', { exact: true }).fill('no es');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await page
        .getByLabel('Contraseña actual', { exact: true })
        .fill('password');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Falta confirmar otro-correo')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar cambio' }).click();
    await expect(page.getByText('Falta confirmar otro-correo')).toBeHidden();

    reiniciarLimites();
    await page.getByRole('button', { name: 'Cambiar, contraseña' }).click();
    await page
        .getByLabel('Contraseña actual', { exact: true })
        .fill('password');
    await page.getByLabel('Contraseña nueva', { exact: true }).fill('password');
    await page.getByLabel('Repite la contraseña nueva').fill('distinta');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByText('Avisos por correo')).toBeHidden();

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page).not.toHaveURL(/mi-cuenta/);
});

test('sin contraseña se crea con un enlace', async ({ page }) => {
    await ingresar(page, 'conclave@example.com', 'password');
    await expect(page).not.toHaveURL(/ingresar/);
    artisan(
        'tinker',
        "--execute=App\\Models\\User::where('email', 'conclave@example.com')->update(['password' => null]);",
    );
    await page.goto('/mi-cuenta');
    await expect(fila(page, 'Contraseña')).toContainText('Sin contraseña');
    await expect(
        page.getByRole('button', { name: 'Cambiar, correo' }),
    ).toBeHidden();
    await expect(page.getByText('Verificación en dos pasos')).toBeHidden();
    await page.getByRole('button', { name: 'Crear, contraseña' }).click();
    await page.getByRole('button', { name: 'Enviar enlace' }).click();
    await expect(page).toHaveURL(/ingresar/);
});
