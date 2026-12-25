import { expect, test } from '@playwright/test';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import {
    artisan,
    celularNuevo,
    ingresar,
    llenarDatos,
    nombresDeTamano,
    reiniciarLimites,
    semanaQueViene,
    tamanos,
    verLista,
} from './apoyo';
import type { Tamano } from './apoyo';

let sesion: Awaited<ReturnType<BrowserContext['storageState']>>;

test.beforeAll(async ({ browser }) => {
    reiniciarLimites();
    artisan(
        'tinker',
        "--execute=require base_path('tests/recorridos/preparar-ahora.php');",
    );
    const page = await browser.newPage();
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();
    sesion = await page.context().storageState();
    await page.close();
});

async function abrir(
    browser: Browser,
    tamano: Tamano,
    ruta = '/agenda',
): Promise<Page> {
    const contexto = await browser.newContext({
        ...tamanos[tamano],
        storageState: sesion,
    });
    const page = await contexto.newPage();
    await page.goto(ruta);

    return page;
}

const elegida = (page: Page) =>
    page.getByRole('region', { name: 'Cita elegida' });

async function verLibres(page: Page, tamano: Tamano) {
    if (tamano === 'celular') {
        await page.getByRole('button', { name: 'Horas libres' }).click();
    }
}

for (const tamano of nombresDeTamano) {
    test(`la cita de un paciente aparece sola, ${tamano}`, async ({
        browser,
        page: paciente,
    }) => {
        test.setTimeout(120_000);
        const nombre = `Llega Sola ${tamano}`;

        await paciente.goto('/reservar');
        const dia = paciente.locator('a.dia').last();
        const fecha = new URL(
            (await dia.getAttribute('href'))!,
            'http://localhost',
        ).searchParams.get('dia');
        const agenda = await abrir(browser, tamano, `/agenda?dia=${fecha}`);

        await dia.click();
        await paciente
            .getByRole('link', { name: 'Continuar', exact: true })
            .click();
        await llenarDatos(paciente, nombre, celularNuevo());
        await verLista(paciente);

        await expect(
            agenda
                .getByRole('list', { name: 'Citas del día' })
                .getByText(nombre, { exact: true }),
        ).toBeVisible({ timeout: 40_000 });
    });

    test(`agendar, mover y cancelar, ${tamano}`, async ({ browser }) => {
        const dia = semanaQueViene(3, 2);
        const page = await abrir(browser, tamano, `/agenda?dia=${dia}`);
        const nombre = `Persona Nueva ${tamano}`;
        const numero = '00000000';

        await verLibres(page, tamano);
        await page
            .getByRole('link', { name: 'Agendar a las 09:00' })
            .filter({ visible: true })
            .click();
        await page.getByRole('combobox', { name: 'Paciente' }).fill(nombre);
        await page.getByRole('option', { name: 'Paciente nuevo' }).click();
        await expect(page.getByLabel('Nombre')).toHaveValue(nombre);
        await page.getByLabel('Celular').fill(numero);
        await page
            .getByRole('button', { name: 'Agendar', exact: true })
            .click();
        await expect(
            page.getByText('Ese celular ya tiene ficha.'),
        ).toBeVisible();
        await page.getByRole('button', { name: 'Es otra persona' }).click();

        const cita = elegida(page);
        await expect(cita).toContainText('09:00');
        await expect(cita).toContainText(nombre);

        await cita.getByRole('link', { name: 'Mover' }).click();
        await page.locator(`a.dia[href*="${dia}"]`).click();
        await page.getByRole('link', { name: 'Otra hora' }).click();
        await page.getByRole('link', { name: '10:30' }).click();
        await page.getByRole('button', { name: 'Mover' }).click();
        await expect(cita).toContainText('10:30');
        await expect(cita).toContainText('Cita movida.');
        await expect(
            cita.getByRole('link', { name: /WhatsApp/ }),
        ).toHaveAttribute('href', /wa\.me/);
        await cita.getByRole('button', { name: 'Más' }).click();
        await expect(
            cita.getByRole('list', { name: 'Historial' }),
        ).toContainText('La movió el odontólogo');

        await cita.getByRole('button', { name: 'Cancelar' }).click();
        await cita.getByRole('button', { name: 'Sí, cancelar' }).click();
        await expect(cita).toContainText('Cita cancelada.');
        await expect(cita.getByRole('link', { name: 'Mover' })).toBeHidden();
        await verLibres(page, tamano);
        await expect(
            page
                .getByRole('link', { name: 'Agendar a las 10:30' })
                .filter({ visible: true }),
        ).toBeVisible();
    });

    test(`agendar a quien ya tiene ficha, ${tamano}`, async ({ browser }) => {
        const page = await abrir(browser, tamano);

        await page
            .getByRole('link', { name: 'Agendar cita' })
            .filter({ visible: true })
            .click();
        await page.locator('a.dia').last().click();
        await page
            .getByRole('link', { name: 'Continuar', exact: true })
            .click();
        await page.getByRole('combobox', { name: 'Paciente' }).fill('dos');
        await page.getByRole('option', { name: /Paciente Dos/ }).click();
        await page
            .getByRole('button', { name: 'Agendar', exact: true })
            .click();
        await expect(elegida(page)).toContainText('Paciente Dos');
    });
}

test('marcar al paciente de ahora y corregir', async ({ browser }) => {
    const page = await abrir(browser, 'computadora');
    const cita = elegida(page);
    const fila = page
        .getByRole('list', { name: 'Citas del día' })
        .getByRole('link', { name: /Paciente Ahora/ });

    await expect(cita).toContainText('Paciente Ahora');
    await cita.getByRole('button', { name: 'Ya vino' }).click();
    await expect(fila).toContainText('Ya vino');
    await expect(cita).toContainText('Paciente Ahora');

    await cita.getByRole('button', { name: 'Corregir' }).click();
    await cita.getByRole('button', { name: 'No vino' }).click();
    await expect(fila).toContainText('No vino');
});

test('marcar una cita que ya pasó, celular', async ({ browser }) => {
    const page = await abrir(browser, 'celular');
    await page.getByRole('button', { name: 'Falta marcar, 1' }).click();
    await page
        .getByRole('listitem')
        .getByRole('link', { name: /Paciente Anterior/ })
        .click();
    await expect(elegida(page)).toContainText('Paciente Anterior');
    await elegida(page).getByRole('button', { name: 'Ya vino' }).click();
    await expect(
        page.getByRole('button', { name: /^Falta marcar/ }),
    ).toBeHidden();
});

test('la semana lleva al día y a la cita', async ({ browser }) => {
    const page = await abrir(browser, 'computadora');
    await page.getByRole('link', { name: 'Semana', exact: true }).click();
    await page.getByRole('link', { name: 'Semana siguiente' }).click();
    await page.getByRole('link', { name: /^15:00, Paciente Dos/ }).click();
    await expect(elegida(page)).toContainText('Paciente Dos');
});

test('al bajar en la semana los días quedan fijos', async ({ browser }) => {
    const page = await abrir(browser, 'computadora', '/agenda/semana');
    await page.setViewportSize({ width: 1440, height: 560 });
    const dias = page.locator('.grilla-dias');
    const antes = (await dias.boundingBox())!;
    await page
        .locator('.grilla-baja')
        .evaluate((caja) => caja.scrollTo(0, 9999));
    await page.evaluate(() => window.scrollTo(0, 9999));

    const medidas = await page.evaluate(() => {
        const caja = (selector: string) =>
            document.querySelector(selector)!.getBoundingClientRect();

        return {
            bajo: document.querySelector('.grilla-baja')!.scrollTop,
            dias: caja('.grilla-dias'),
            citas: caja('.grilla-baja').top,
            menu: caja('.marco-barra').bottom,
        };
    });

    expect(medidas.bajo).toBeGreaterThan(0);
    expect(medidas.dias.height).toBe(antes.height);
    expect(medidas.dias.top).toBeGreaterThanOrEqual(medidas.menu);
    expect(medidas.citas).toBeGreaterThanOrEqual(medidas.dias.bottom);
});
