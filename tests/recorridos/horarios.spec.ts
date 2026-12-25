import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { ingresar } from './apoyo';

let sesion: Awaited<ReturnType<BrowserContext['storageState']>>;

test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();
    sesion = await page.context().storageState();
    await page.close();
});

test.beforeEach(async ({ context, page }) => {
    await context.addCookies(sesion.cookies);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/horarios');
});

const borde = (page: Page, nombre: string) =>
    page.getByRole('slider', { name: nombre });
const guardar = (page: Page) => page.getByRole('button', { name: 'Guardar' });

async function deHasta(page: Page, nombre: string, horas: number) {
    const asa = borde(page, nombre);
    const { x, y, width, height } = (await asa.boundingBox())!;
    const riel = (await page.locator('.riel').first().boundingBox())!;
    const [desde, hasta] = await page
        .locator('.barra')
        .first()
        .evaluate((barra) => {
            const { left, width } = barra.getBoundingClientRect();

            return [left, left + width];
        });
    const porHora = (hasta - desde) / 4;
    const inicio = { x: x + width / 2, y: y + height / 2 };
    const lado = nombre.includes('cierra') ? x + width - 24 : x + 24;
    const destino = lado + horas * porHora;

    return { inicio, destino: { x: destino, y: inicio.y }, riel };
}

test('arrastrar con el mouse va de media en media hora', async ({ page }) => {
    const cierre = borde(page, 'Lunes, tramo 1, cierra');
    const { inicio, destino } = await deHasta(
        page,
        'Lunes, tramo 1, cierra',
        -1.4,
    );
    await expect(guardar(page)).toBeDisabled();
    await page.mouse.move(inicio.x, inicio.y);
    await page.mouse.down();
    await page.mouse.move(destino.x, destino.y, { steps: 8 });
    await expect(cierre).toHaveAttribute('data-moviendo', '10:30');
    await page.mouse.up();
    await expect(cierre).toHaveAttribute('aria-valuetext', '10:30');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(guardar(page)).toBeEnabled();
});

test('al llegar al borde la escala se amplía', async ({ page }) => {
    const cierre = borde(page, 'Lunes, tramo 2, cierra');
    const { inicio, riel } = await deHasta(page, 'Lunes, tramo 2, cierra', 0);
    await page.mouse.move(inicio.x, inicio.y);
    await page.mouse.down();
    await page.mouse.move(riel.x + riel.width + 30, inicio.y, { steps: 6 });
    await expect(cierre).toHaveAttribute('aria-valuetext', '23:30');
    await page.mouse.up();
    await expect(cierre).toHaveAttribute('aria-valuetext', '23:30');
});

test('los tramos no se cruzan', async ({ page }) => {
    const cierre = borde(page, 'Lunes, tramo 1, cierra');
    const { inicio, destino } = await deHasta(
        page,
        'Lunes, tramo 1, cierra',
        6,
    );
    await page.mouse.move(inicio.x, inicio.y);
    await page.mouse.down();
    await page.mouse.move(destino.x, destino.y, { steps: 10 });
    await page.mouse.up();
    await expect(cierre).toHaveAttribute('aria-valuetext', '14:00');

    const abre = borde(page, 'Lunes, tramo 2, abre');
    await abre.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(abre).toHaveAttribute('aria-valuetext', '14:00');
    await page.keyboard.press('ArrowRight');
    await expect(abre).toHaveAttribute('aria-valuetext', '14:30');
});

test('agregar, quitar, apagar y prender un día', async ({ page }) => {
    const sabado = page.getByRole('listitem').filter({ hasText: 'Sábado' });
    const barras = sabado.locator('.barra');
    await page.getByRole('button', { name: 'Agregar tramo, sábado' }).click();
    await expect(barras).toHaveCount(2);
    await page.getByRole('button', { name: /^Sábado, tramo 2,/ }).click();
    await page.getByRole('button', { name: 'Quitar' }).click();
    await expect(barras).toHaveCount(1);

    const riel = (await sabado.locator('.riel').boundingBox())!;
    await page.mouse.click(riel.x + riel.width * 0.7, riel.y + 20);
    await expect(barras).toHaveCount(2);

    const antes = await barras.first().textContent();
    const interruptor = page.getByRole('switch', { name: 'Sábado' });
    await interruptor.click();
    await expect(sabado).toContainText('Cerrado');
    await expect(barras).toHaveCount(0);
    await interruptor.click();
    await expect(barras).toHaveCount(2);
    await expect(barras.first()).toHaveText(antes!);

    await page.getByRole('switch', { name: 'Domingo' }).click();
    await expect(
        page.getByRole('listitem').filter({ hasText: 'Domingo' }),
    ).not.toContainText('Cerrado');
});

test('en Desde y Hasta solo salen horas que no cruzan', async ({ page }) => {
    await page.getByRole('button', { name: /^Lunes, tramo 1/ }).click();
    const cuadro = page.getByRole('dialog');
    const opciones = (nombre: string) =>
        cuadro.getByLabel(nombre).locator('option').allTextContents();
    expect((await opciones('Hasta')).at(-1)).toBe('14:00');
    expect((await opciones('Desde')).at(-1)).toBe('11:30');
    await page.keyboard.press('Escape');
    await expect(cuadro).toBeHidden();
    await expect(
        page.getByRole('button', { name: /^Lunes, tramo 1/ }),
    ).toBeFocused();
});

test('avisa antes de salir sin guardar', async ({ page }) => {
    await page.getByRole('link', { name: 'Servicios' }).click();
    await expect(page).toHaveURL(/servicios/);
    await page.getByRole('link', { name: 'Horarios' }).click();
    await expect(page).toHaveURL(/horarios/);
    const cierre = borde(page, 'Viernes, tramo 2, cierra');
    await cierre.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cierre).toHaveAttribute('aria-valuetext', '19:30');

    const aviso = page.getByRole('dialog', { name: 'No guardaste el horario' });
    await page.getByRole('link', { name: 'Bloqueos' }).click();
    await expect(aviso).toBeVisible();
    await aviso.getByRole('button', { name: 'Seguir aquí' }).click();
    await expect(aviso).toBeHidden();
    await expect(cierre).toHaveAttribute('aria-valuetext', '19:30');

    await page.goBack();
    await expect(aviso).toBeVisible();
    await expect(page).toHaveURL(/horarios/);
    await aviso.getByRole('button', { name: 'Seguir aquí' }).click();
    await expect(cierre).toHaveAttribute('aria-valuetext', '19:30');

    await page.getByRole('link', { name: 'Bloqueos' }).click();
    await aviso.getByRole('button', { name: 'Salir sin guardar' }).click();
    await expect(page).toHaveURL(/bloqueos/);
    await page.getByRole('link', { name: 'Horarios' }).click();
    await expect(cierre).toHaveAttribute('aria-valuetext', '20:00');
});

test('con el dedo se arrastra y la página no se mueve', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const cierre = borde(page, 'Martes, tramo 1, cierra');
    await cierre.scrollIntoViewIfNeeded();
    const caja = (await cierre.boundingBox())!;
    expect(caja.width).toBeGreaterThanOrEqual(40);
    expect(caja.height).toBeGreaterThanOrEqual(48);

    const cdp = await page.context().newCDPSession(page);
    const y = caja.y + caja.height / 2;
    const x = caja.x + caja.width / 2;
    const tocar = (type: string, puntos: { x: number; y: number }[]) =>
        cdp.send('Input.dispatchTouchEvent', {
            type: type as 'touchStart',
            touchPoints: puntos,
        });
    const antes = await page.evaluate(() => window.scrollY);
    await tocar('touchStart', [{ x, y }]);

    for (let i = 1; i <= 8; i++) {
        await tocar('touchMove', [{ x: x - i * 5, y }]);
    }

    await tocar('touchEnd', []);
    await expect(cierre).not.toHaveAttribute('aria-valuetext', '12:00');
    expect(await page.evaluate(() => window.scrollY)).toBe(antes);
});
