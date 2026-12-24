import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { nombresDeTamano, tamanos } from './apoyo';

type Alturas = { luz: number; palabra: number; muela: number; boton: number };

async function bajar(page: Page, y: number): Promise<Alturas> {
    await page.evaluate((alto) => window.scrollTo(0, alto), y);
    await page.waitForTimeout(1200);

    return page.evaluate(() => {
        const arriba = (selector: string) =>
            document.querySelector(selector)!.getBoundingClientRect().top;

        return {
            luz: arriba('main .escena-luz'),
            palabra: arriba('main .escena-palabra'),
            muela: arriba('main .escena-objeto'),
            boton: arriba('main .escena-accion a'),
        };
    });
}

for (const tamano of nombresDeTamano) {
    test.describe(tamano, () => {
        test.use(tamanos[tamano]);

        test('al bajar, cada capa va a su velocidad', async ({ page }) => {
            await page.goto('/');
            await expect(page.locator('.muela-lista')).toBeAttached();

            const inicio = await bajar(page, 0);
            const abajo = await bajar(page, 400);
            const luz = inicio.luz - abajo.luz;
            const palabra = inicio.palabra - abajo.palabra;
            const muela = inicio.muela - abajo.muela;

            expect(inicio.boton - abajo.boton).toBeCloseTo(400, 0);
            expect(luz - palabra).toBeGreaterThan(30);
            expect(muela - luz).toBeGreaterThan(150);

            const vuelta = await bajar(page, 0);
            expect(vuelta.palabra).toBeCloseTo(inicio.palabra, 0);
            expect(vuelta.muela).toBeCloseTo(inicio.muela, 0);
        });

        test('la palabra se lee entera y nada se sale', async ({ page }) => {
            await page.goto('/');
            await page.evaluate(() => document.fonts.ready);

            const medida = await page.evaluate(() => {
                const rango = document.createRange();
                rango.selectNodeContents(document.querySelector('h1')!);
                const caja = rango.getBoundingClientRect();
                const ancho = document.documentElement.clientWidth;

                return {
                    izquierda: caja.left / ancho,
                    derecha: caja.right / ancho,
                    desborde:
                        document.documentElement.scrollWidth -
                        window.innerWidth,
                };
            });

            expect(medida.izquierda).toBeGreaterThanOrEqual(0);
            expect(medida.derecha).toBeLessThanOrEqual(1);
            expect(medida.derecha - medida.izquierda).toBeGreaterThan(0.8);
            expect(medida.desborde).toBeLessThanOrEqual(0);
        });
    });
}

test('con movimiento reducido la portada queda quieta y sirve', async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('main .muela-foto')).toBeVisible();
    await expect(page.locator('.muela-lista')).toHaveCount(0);

    await bajar(page, 300);
    expect(
        await page.evaluate(
            () => document.querySelector<HTMLElement>('h1')!.style.transform,
        ),
    ).toBe('');

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('link', { name: 'Agendar cita' }).click();
    await expect(
        page.getByRole('heading', { name: 'Elige el día' }),
    ).toBeVisible();
});

test('sin WebGL se ve la foto y la página funciona', async ({ page }) => {
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');

    await expect(page.locator('main .muela-foto')).toBeVisible();
    await expect(page.locator('.muela-lista')).toHaveCount(0);

    await page.getByRole('link', { name: 'Limpieza' }).click();
    await expect(
        page.getByRole('heading', { name: 'Elige el día' }),
    ).toBeVisible();
});
