import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { elegirDia, enDias, ingresar } from './apoyo';

let sesion: Awaited<ReturnType<BrowserContext['storageState']>>;

test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();
    sesion = await page.context().storageState();
    await page.close();
});

const ano = Number(enDias(0).slice(0, 4)) + 1;

test.beforeEach(async ({ context, page }) => {
    await context.addCookies(sesion.cookies);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/bloqueos');
});

const dia = (page: Page, nombre: string) =>
    page.getByRole('table').getByRole('button', { name: nombre });
const bloqueados = (page: Page) =>
    page.getByRole('list', { name: 'Bloqueados' });
const quitarEse = (page: Page, texto: string) =>
    bloqueados(page)
        .getByRole('listitem')
        .filter({ hasText: texto })
        .getByRole('button', { name: /^Quitar/ })
        .click();

test('un día, con un toque para bloquear y otro para quitar', async ({
    page,
}) => {
    await expect(
        page.getByRole('table').locator('button:not(:disabled)').first(),
    ).toHaveAccessibleName(/, hoy/);
    await elegirDia(page, `${ano}-03-15`);
    await page.getByRole('button', { name: 'Bloquear el día' }).click();
    await expect(dia(page, `15 de marzo de ${ano}`)).toHaveAccessibleName(
        /bloqueado$/,
    );
    await expect(bloqueados(page)).toContainText('15 mar');
    await page.getByRole('button', { name: 'Quitar bloqueo' }).last().click();
    await expect(
        page.getByRole('button', { name: 'Bloquear el día' }),
    ).toBeVisible();
    await expect(bloqueados(page).getByText('15 mar')).toBeHidden();
});

test('solo unas horas', async ({ page }) => {
    await elegirDia(page, `${ano}-03-16`);
    await page.getByRole('button', { name: 'Solo unas horas' }).click();
    await page.getByLabel('Desde').selectOption('15:00');
    await page.getByLabel('Hasta').selectOption('14:00');
    await page.getByRole('button', { name: 'Bloquear esas horas' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByLabel('Hasta').selectOption('17:00');
    await page.getByRole('button', { name: 'Bloquear esas horas' }).click();
    await expect(
        page.getByText('Bloqueado de 15:00 a 17:00', { exact: true }),
    ).toBeVisible();
    await expect(dia(page, `16 de marzo de ${ano}`)).toHaveAccessibleName(
        /bloqueado de 15:00 a 17:00$/,
    );
    await quitarEse(page, '16 mar');
    await expect(bloqueados(page).getByText('16 mar')).toBeHidden();
});

test('varios días que cruzan de año', async ({ page }) => {
    await elegirDia(page, `${ano}-12-30`);
    await page.getByRole('button', { name: 'Varios días' }).click();
    await expect(page.getByText('Toca el último día')).toBeVisible();
    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await dia(page, `2 de enero de ${ano + 1}`)
        .first()
        .click();
    await page.getByLabel('Motivo, opcional').fill('Viaje');
    await page.getByRole('button', { name: 'Bloquear 4 días' }).click();
    await expect(bloqueados(page)).toContainText('30 dic al 2 ene');
    await expect(bloqueados(page)).toContainText('Viaje');
    await expect(dia(page, `1 de enero de ${ano + 1}`).first()).toHaveAttribute(
        'data-bloqueo',
        'entero',
    );
    await dia(page, `1 de enero de ${ano + 1}`)
        .first()
        .click();
    await expect(page.getByText('Viaje. Del 30 dic al 2 ene')).toBeVisible();
    await page.getByRole('button', { name: 'Quitar bloqueo' }).last().click();
    await expect(bloqueados(page).getByText('30 dic')).toBeHidden();
});

test('el calendario se usa con el teclado', async ({ page }) => {
    await elegirDia(page, `${ano}-12-31`);
    await page.keyboard.press('ArrowRight');
    await expect(dia(page, `1 de enero de ${ano + 1}`).first()).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(dia(page, `1 de febrero de ${ano + 1}`).first()).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Motivo, opcional')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(bloqueados(page)).toContainText('1 feb');
    await quitarEse(page, '1 feb');
    await expect(bloqueados(page).getByText('1 feb')).toBeHidden();
});
