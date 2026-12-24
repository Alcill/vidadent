import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { artisan, nombresDeTamano, tamanos } from './apoyo';

const figura = (nombre: string) => `tests/figuras/${nombre}.svg`;
const capas = [1, 2, 3, 4].map((i) => `--capa=${figura(`capa-${i}`)}`);

test.afterAll(() => artisan('vidadent:logo', '--quitar'));

async function bajar(page: Page, avance: number) {
    await page.evaluate(
        (parte) => window.scrollTo(0, 0.9 * window.innerHeight * parte),
        avance,
    );
    await page.waitForTimeout(900);

    return page.evaluate(() => {
        const caja = (que: string) =>
            document.querySelector(que)!.getBoundingClientRect();
        const tocado = (elemento: Element) => {
            const { left, top, width, height } =
                elemento.getBoundingClientRect();

            return [0.1, 0.5, 0.9].every((x) =>
                elemento.contains(
                    document.elementFromPoint(
                        left + width * x,
                        top + height / 2,
                    ),
                ),
            );
        };

        return {
            fija: caja('.escena-fija').top,
            muela: caja('main .escena-objeto').bottom,
            palabra: Number(
                getComputedStyle(document.querySelector('h1')!).opacity,
            ),
            piezas: [...document.querySelectorAll('.logo-pieza')].map((p) => ({
                opacidad: Number(getComputedStyle(p).opacity),
                x: p.getBoundingClientRect().x,
                y: p.getBoundingClientRect().y,
                ancho: p.getBoundingClientRect().width,
                centro:
                    (p.getBoundingClientRect().left +
                        p.getBoundingClientRect().right) /
                    2 /
                    document.documentElement.clientWidth,
            })),
            agendar: tocado(document.querySelector('.escena-accion a')!),
            misCitas: tocado(document.querySelector('.escena-fija > a')!),
            desborde: document.documentElement.scrollWidth - window.innerWidth,
        };
    });
}

for (const [caso, orden] of [
    ['con capas', capas],
    ['con un logo entero', []],
] as const) {
    test.describe(caso, () => {
        test.beforeAll(() =>
            artisan('vidadent:logo', figura('logo'), ...orden),
        );

        for (const tamano of nombresDeTamano) {
            test.describe(tamano, () => {
                test.use(tamanos[tamano]);

                test('el logo se arma al bajar y se desarma al subir', async ({
                    page,
                }) => {
                    await page.goto('/');
                    await expect(page.locator('.muela-lista')).toBeAttached();

                    const inicio = await bajar(page, 0);
                    const mitad = await bajar(page, 0.5);
                    const armado = await bajar(page, 1);

                    for (const momento of [inicio, mitad, armado]) {
                        expect(momento.fija).toBeCloseTo(0, 0);
                        expect(momento.agendar).toBe(true);
                        expect(momento.misCitas).toBe(true);
                        expect(momento.desborde).toBeLessThanOrEqual(0);
                    }

                    expect(inicio.palabra).toBe(1);
                    expect(inicio.piezas).toHaveLength(orden.length || 1);
                    expect(inicio.piezas.every((p) => p.opacidad === 0)).toBe(
                        true,
                    );
                    expect(mitad.palabra).toBe(0);
                    expect(mitad.piezas.some((p) => p.opacidad > 0)).toBe(true);
                    expect(armado.muela).toBeLessThan(0);

                    for (const pieza of armado.piezas) {
                        expect(pieza.opacidad).toBe(1);
                        expect(pieza.centro).toBeCloseTo(0.5, 2);
                        expect(pieza.x).toBeCloseTo(armado.piezas[0].x, 0);
                        expect(pieza.y).toBeCloseTo(armado.piezas[0].y, 0);
                        expect(pieza.ancho).toBeCloseTo(
                            armado.piezas[0].ancho,
                            0,
                        );
                    }

                    const vuelta = await bajar(page, 0);
                    expect(vuelta.palabra).toBe(1);
                    expect(vuelta.muela).toBeCloseTo(inicio.muela, 0);
                    expect(vuelta.piezas.every((p) => p.opacidad === 0)).toBe(
                        true,
                    );
                });
            });
        }

        test('con menos movimiento el logo está quieto', async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.goto('/');
            await expect(page.locator('.logo-quieto')).toBeVisible();
            await expect(page.locator('.logo-pieza')).toHaveCount(0);
            await expect(page.locator('.escena-fija')).toHaveCount(0);
        });

        test('las demás pantallas llevan el logo', async ({ page }) => {
            await page.goto('/ingresar');
            const logo = page.getByRole('img', { name: 'Vidadent' });
            await expect(logo).toBeVisible();
            expect(
                await logo.evaluate((i: HTMLImageElement) => i.naturalWidth),
            ).toBeGreaterThan(0);
        });
    });
}

test('sin logo queda como antes', async ({ page }) => {
    artisan('vidadent:logo', '--quitar');
    await page.goto('/');
    await expect(page.locator('main .muela-foto')).toBeVisible();
    await expect(
        page.locator('.escena-fija, .logo-pieza, .logo-quieto'),
    ).toHaveCount(0);
    expect(
        await page
            .locator('main .escena')
            .evaluate((e) => e.clientHeight / window.innerHeight),
    ).toBeCloseTo(1, 1);
    await page.goto('/ingresar');
    await expect(page.locator('header img')).toHaveCount(0);
    await expect(
        page.getByRole('link', { name: 'Vidadent', exact: true }),
    ).toBeVisible();
});
