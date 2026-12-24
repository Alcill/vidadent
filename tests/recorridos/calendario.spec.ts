import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { enDias, ingresar } from './apoyo';

let sesion: Awaited<ReturnType<BrowserContext['storageState']>>;

test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();
    sesion = await page.context().storageState();
    await page.close();
});

test.beforeEach(({ context }) => context.addCookies(sesion.cookies));

const calendario = (page: Page) =>
    page.getByRole('dialog', { name: 'Calendario' });
const boton = (page: Page) =>
    page.getByRole('button', { name: 'Ir a una fecha' });
const titulo = (page: Page) => calendario(page).getByRole('heading');
const abierto = (page: Page) =>
    calendario(page).locator('button[aria-pressed="true"]');

async function medir(page: Page) {
    await calendario(page).evaluate((cuadro) =>
        Promise.all(cuadro.getAnimations().map((a) => a.finished)),
    );

    return calendario(page).evaluate((cuadro) => {
        const { left, top, right, bottom } = cuadro.getBoundingClientRect();
        const dias = [...cuadro.querySelectorAll('td button')].map((dia) =>
            dia.getBoundingClientRect(),
        );

        return {
            left,
            top,
            right,
            bottom,
            ancho: document.documentElement.clientWidth,
            alto: window.innerHeight,
            oculto: cuadro.scrollHeight - cuadro.clientHeight,
            menor: Math.min(...dias.flatMap((d) => [d.width, d.height])),
            derecha: Math.max(...dias.map((d) => d.right)),
        };
    });
}

for (const [ancho, alto] of [
    [360, 740],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
]) {
    test(`el calendario entra entero, ${ancho}`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });

        for (const [ruta, nombre] of [
            ['/agenda', 'Ir a una fecha'],
            ['/agenda/semana', 'Ir a una fecha'],
            ['/bloqueos', 'Calendario, desde'],
            ['/bloqueos', 'Calendario, hasta'],
        ]) {
            await page.goto(ruta);

            if (ruta === '/bloqueos') {
                await page.getByRole('button', { name: 'Varios días' }).click();
            }

            const ancla = page.getByRole('button', { name: nombre });
            await ancla.click();
            const caja = await medir(page);

            expect(caja.left).toBeGreaterThanOrEqual(0);
            expect(caja.top).toBeGreaterThanOrEqual(0);
            expect(caja.right).toBeLessThanOrEqual(caja.ancho);
            expect(caja.bottom).toBeLessThanOrEqual(caja.alto);
            expect(caja.derecha).toBeLessThanOrEqual(caja.right);
            expect(caja.oculto).toBeLessThanOrEqual(1);
            expect(caja.menor).toBeGreaterThanOrEqual(44);

            if (ancho < 768) {
                expect(caja.left).toBe(0);
                expect(caja.right).toBe(caja.ancho);
                expect(caja.bottom).toBe(caja.alto);
            } else {
                const { x, width } = (await ancla.boundingBox())!;
                const borde = Math.max(x + width, 8 + caja.right - caja.left);
                expect(caja.right).toBeCloseTo(borde, 0);
            }

            await page.keyboard.press('Escape');
            await expect(calendario(page)).toBeHidden();
            await expect(ancla).toBeFocused();
        }
    });
}

test('si no entra abajo, abre hacia arriba', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 700 });
    await page.goto('/bloqueos');
    const ancla = page.getByRole('button', { name: 'Calendario, día' });
    await ancla.evaluate((b) => {
        const caja = b.closest<HTMLElement>('.marco')!;
        caja.style.paddingTop = '300px';
        window.scrollTo(0, 0);
    });
    await ancla.click();
    const caja = await medir(page);
    expect(caja.top).toBeGreaterThanOrEqual(0);
    expect(caja.bottom).toBeLessThanOrEqual((await ancla.boundingBox())!.y);
});

test('cambia de mes en fin de año, va a una fecha y vuelve a hoy', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/agenda?dia=2027-12-31');
    await boton(page).click();
    await expect(titulo(page)).toHaveText('Diciembre 2027');
    await expect(abierto(page)).toHaveAccessibleName(
        'viernes 31 de diciembre de 2027',
    );

    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await expect(titulo(page)).toHaveText('Enero 2028');
    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await expect(titulo(page)).toHaveText('Febrero 2028');
    await page.getByRole('button', { name: 'Mes anterior' }).click();

    await calendario(page)
        .getByRole('button', { name: 'domingo 2 de enero de 2028, cerrado' })
        .click();
    await expect(page).toHaveURL(/dia=2028-01-02/);
    await expect(calendario(page)).toBeHidden();
    await expect(boton(page)).toBeFocused();

    await boton(page).click();
    await calendario(page).getByRole('button', { name: 'Hoy' }).click();
    await expect(page).toHaveURL(new RegExp(`dia=${enDias(0)}`));
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();

    await boton(page).click();
    await expect(abierto(page)).toHaveAccessibleName(/, hoy/);
    await expect(
        calendario(page).getByRole('button', { name: 'Hoy', exact: true }),
    ).toBeHidden();
    await page.mouse.click(20, 500);
    await expect(calendario(page)).toBeHidden();
    await expect(boton(page)).toBeFocused();
});

test('se usa entero con el teclado', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/agenda/semana?dia=2027-12-30');
    await boton(page).focus();
    await page.keyboard.press('Enter');

    const dia = (nombre: string) =>
        calendario(page).getByRole('button', { name: nombre });
    await expect(dia('jueves 30 de diciembre de 2027')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(dia('sábado 1 de enero de 2028')).toBeFocused();
    await expect(titulo(page)).toHaveText('Enero 2028');
    await page.keyboard.press('ArrowUp');
    await expect(dia('sábado 25 de diciembre de 2027')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(dia('lunes 20 de diciembre de 2027')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(dia('jueves 20 de enero de 2028')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/dia=2028-01-20/);
    await expect(boton(page)).toBeFocused();
});

test('en bloqueos se escribe o se elige, y no deja lo pasado', async ({
    page,
}) => {
    await page.goto('/bloqueos');
    const campo = page.getByLabel('Día', { exact: true });
    await campo.fill('5/1/2028');
    await campo.blur();
    await expect(campo).toHaveValue('05/01/2028');

    await page.getByRole('button', { name: 'Calendario, día' }).click();
    await expect(abierto(page)).toHaveAccessibleName(
        'miércoles 5 de enero de 2028',
    );
    await calendario(page)
        .getByRole('button', { name: 'viernes 7 de enero de 2028' })
        .click();
    await expect(campo).toHaveValue('07/01/2028');

    await page.getByRole('button', { name: 'Calendario, día' }).click();
    await calendario(page).getByRole('button', { name: 'Hoy' }).click();
    await page.getByRole('button', { name: 'Calendario, día' }).click();
    await expect(
        calendario(page).locator('td button:not(:disabled)').first(),
    ).toHaveAccessibleName(/, hoy/);
    await page.keyboard.press('Escape');

    await campo.fill('mañana');
    await page.getByRole('button', { name: 'Bloquear' }).click();
    await expect(
        page.getByText('Escribe la fecha así, 25/12/2026.'),
    ).toBeVisible();
});
