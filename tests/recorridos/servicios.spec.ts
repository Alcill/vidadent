import { expect, test } from '@playwright/test';
import type { BrowserContext } from '@playwright/test';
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
    await page.goto('/servicios');
});

test('varios toques seguidos son un solo guardado', async ({ page }) => {
    const guardados: string[] = [];
    page.on('request', (r) => {
        if (r.method() === 'PUT') {
            guardados.push(r.postData() ?? '');
        }
    });
    const tiempo = page.getByRole('group', { name: 'Tiempo, Endodoncia' });
    const mas = tiempo.getByRole('button', { name: /^Más/ });
    const menos = tiempo.getByRole('button', { name: /^Menos/ });

    for (let i = 0; i < 9; i++) {
        await mas.click({ force: true });
    }

    await expect(tiempo).toContainText('4 h');
    await expect(mas).toHaveAttribute('aria-disabled', 'true');
    await expect(
        page.getByText('Las citas ya agendadas no cambian'),
    ).toBeVisible();
    await expect.poll(() => guardados.length).toBe(1);
    expect(guardados[0]).toContain('240');
    await page.reload();
    await expect(tiempo).toContainText('4 h');

    for (let i = 0; i < 12; i++) {
        await menos.click({ force: true });
    }

    await expect(tiempo).toContainText('30 min');
    await expect(menos).toHaveAttribute('aria-disabled', 'true');
    await mas.click();
    await mas.click();
    await page.getByRole('link', { name: 'Horarios' }).click();
    await expect(page).toHaveURL(/horarios/);
    await page.getByRole('link', { name: 'Servicios' }).click();
    await expect(tiempo).toContainText('1 h 30');
});

test('si no se guarda, vuelve y dice por qué', async ({ page }) => {
    const tiempo = page.getByRole('group', { name: 'Tiempo, Curación' });
    const mas = tiempo.getByRole('button', { name: /^Más/ });
    await page.route('**/servicios/*', (ruta) =>
        ruta.request().method() === 'PUT' ? ruta.abort() : ruta.continue(),
    );
    await mas.click();
    await expect(tiempo).toContainText('1 h 30');
    await expect(page.getByRole('alert')).toHaveText(
        'No se guardó. Revisa la conexión.',
    );
    await expect(
        tiempo.getByText('1 h', { exact: true }).first(),
    ).toBeVisible();

    await page.unroute('**/servicios/*');
    await page.route('**/servicios/*', (ruta) =>
        ruta.fulfill({
            status: 422,
            json: {
                message: 'Ese servicio ya existe.',
                errors: { nombre: ['Ese servicio ya existe.'] },
            },
        }),
    );
    await mas.click();
    await expect(page.getByRole('alert')).toHaveText('Ese servicio ya existe.');
    await expect(
        tiempo.getByText('1 h', { exact: true }).first(),
    ).toBeVisible();
});

test('crear, cambiar y apagar un servicio', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo servicio' }).click();
    await page.getByLabel('Nombre').fill('Consulta');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByLabel('Nombre')).toHaveAttribute(
        'aria-invalid',
        'true',
    );
    await page.getByLabel('Nombre').fill('Blanqueamiento');
    await page.getByRole('button', { name: 'Guardar' }).click();
    const interruptor = page.getByRole('switch', { name: 'Blanqueamiento' });
    await expect(interruptor).toBeChecked();
    await interruptor.click();
    await expect(interruptor).not.toBeChecked();
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expect(interruptor).not.toBeChecked();
});
