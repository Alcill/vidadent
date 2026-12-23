import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

type Cajas = { palabra: number; muela: number; alto: number };

async function irA(page: Page, avance: number): Promise<Cajas> {
    await page.evaluate((p) => {
        const seccion = document.querySelector<HTMLElement>('.portada')!;
        const escenario = document.querySelector<HTMLElement>('.escenario')!;
        window.scrollTo(0, (seccion.offsetHeight - escenario.clientHeight) * p);
    }, avance);
    await page.waitForTimeout(1200);

    return page.evaluate(() => {
        const centro = (caja: DOMRect) => caja.top + caja.height / 2;

        return {
            palabra: centro(
                document.querySelector('h1')!.getBoundingClientRect(),
            ),
            muela: centro(
                document
                    .querySelector('canvas')!
                    .parentElement!.getBoundingClientRect(),
            ),
            alto: document.querySelector('.escenario')!.clientHeight,
        };
    });
}

for (const [nombre, viewport] of [
    ['celular', { width: 390, height: 844 }],
    ['computadora', { width: 1440, height: 900 }],
] as const) {
    test(`a media bajada la palabra y la muela se separan, ${nombre}`, async ({
        page,
    }) => {
        await page.setViewportSize(viewport);
        await page.goto('/');
        await expect(page.locator('.muela-lista')).toBeAttached();

        const inicio = await irA(page, 0);
        const medio = await irA(page, 0.5);
        const separacion =
            medio.muela - medio.palabra - (inicio.muela - inicio.palabra);

        expect(separacion / inicio.alto).toBeGreaterThanOrEqual(0.2);

        await irA(page, 1);
        await expect(
            page.getByText('Elige el día y la hora de tu cita'),
        ).toBeVisible();

        const vuelta = await irA(page, 0);
        expect(vuelta.palabra).toBeCloseTo(inicio.palabra, 0);
        expect(vuelta.muela).toBeCloseTo(inicio.muela, 0);
    });

    test(`la palabra va de lado a lado, ${nombre}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto('/');
        await page.evaluate(() => document.fonts.ready);

        const medida = await page.evaluate(() => {
            const rango = document.createRange();
            rango.selectNodeContents(document.querySelector('h1')!);

            return {
                palabra:
                    rango.getBoundingClientRect().width /
                    document.documentElement.clientWidth,
                desborde:
                    document.documentElement.scrollWidth - window.innerWidth,
            };
        });

        expect(medida.palabra).toBeGreaterThan(0.96);
        expect(medida.palabra).toBeLessThanOrEqual(1);
        expect(medida.desborde).toBeLessThanOrEqual(0);
    });
}

test('con movimiento reducido la portada queda quieta y sirve', async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    await expect(page.getByAltText('Muela de porcelana')).toBeVisible();
    await expect(page.locator('.muela-lista')).toHaveCount(0);

    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(300);
    expect(
        await page.evaluate(
            () => document.querySelector<HTMLElement>('h1')!.style.transform,
        ),
    ).toBe('');

    await page.getByRole('link', { name: 'Agendar una cita' }).first().click();
    await expect(
        page.getByRole('heading', { name: '¿Qué necesitas?' }),
    ).toBeVisible();
});

test('sin WebGL se ve la foto y la página funciona', async ({ page }) => {
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');

    await expect(page.getByAltText('Muela de porcelana')).toBeVisible();
    await expect(page.locator('.muela-lista')).toHaveCount(0);

    await page.getByRole('link', { name: /Limpieza/ }).click();
    await expect(
        page.getByRole('heading', { name: 'Elige el día' }),
    ).toBeVisible();
});
