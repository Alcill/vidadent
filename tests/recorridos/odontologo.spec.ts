import { execFileSync } from 'node:child_process';
import { devices, expect, test } from '@playwright/test';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { ambiente } from '../../playwright.config';
import { textoDelCorreo } from './correos';

const { defaultBrowserType: _, ...celular } = devices['Pixel 7'];
const tamanos = {
    computadora: {
        viewport: { width: 1440, height: 900 },
        isMobile: false,
        hasTouch: false,
    },
    celular,
};

function enDias(dias: number): string {
    const fecha = new Date(
        new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' }),
    );
    fecha.setUTCDate(fecha.getUTCDate() + dias);

    return fecha.toISOString().slice(0, 10);
}

function miercolesSiguiente(): string {
    const dia = new Date(`${enDias(0)}T00:00:00Z`).getUTCDay();

    return enDias(((10 - dia) % 7) + 14);
}

let sesion: Awaited<ReturnType<BrowserContext['storageState']>>;

test.beforeAll(async ({ browser }) => {
    execFileSync(
        'php',
        [
            'artisan',
            'tinker',
            "--execute=require base_path('tests/recorridos/preparar-ahora.php');",
        ],
        { env: { ...process.env, ...ambiente } },
    );
    const page = await browser.newPage();
    await page.goto('/ingresar');
    await page.getByLabel('Correo').fill('odontologo@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('password');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
    sesion = await page.context().storageState();
    await page.close();
});

async function abrir(
    browser: Browser,
    tamano: keyof typeof tamanos,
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

for (const tamano of ['computadora', 'celular'] as const) {
    test(`la reserva de un paciente aparece sola, ${tamano}`, async ({
        browser,
        page: paciente,
        request,
    }) => {
        test.setTimeout(120_000);
        const email = `sola-${tamano}-${Date.now()}@example.com`;
        const nombre = `Llega Sola ${tamano}`;

        await paciente.goto('/reservar');
        await paciente.getByRole('link', { name: /Consulta/ }).click();
        const dia = paciente.locator('[data-dia]').last();
        const fecha = new URL(
            (await dia.getAttribute('href'))!,
            'http://localhost',
        ).searchParams.get('dia');

        const agenda = await abrir(browser, tamano, `/agenda?dia=${fecha}`);
        await agenda
            .getByRole('button', { name: 'Anotar cita' })
            .filter({ visible: true })
            .click();
        await agenda
            .getByRole('combobox', { name: 'Paciente' })
            .fill('escribiendo');

        await dia.click();
        await paciente
            .getByRole('region', { name: 'Mañana' })
            .getByRole('link')
            .first()
            .click();
        await paciente.getByLabel('Nombre completo').fill(nombre);
        await paciente.getByLabel('Teléfono').fill('00000000');
        await paciente.getByLabel('Correo').fill(email);
        await paciente.getByRole('button', { name: 'Enviar código' }).click();
        const texto = await textoDelCorreo(
            request,
            email,
            'Tu código para reservar',
        );
        await paciente
            .getByLabel('Código de 6 números')
            .pressSequentially(texto.match(/\b\d{6}\b/)![0]);
        await expect(
            paciente.getByRole('heading', { name: 'Tu cita está reservada' }),
        ).toBeVisible();

        await expect(
            agenda.locator('main').getByText(nombre, { exact: true }),
        ).toBeAttached({ timeout: 40_000 });
        await expect(
            agenda.getByRole('combobox', { name: 'Paciente' }),
        ).toHaveValue('escribiendo');
        await expect(
            agenda.getByRole('combobox', { name: 'Paciente' }),
        ).toBeFocused();
        await agenda.keyboard.press('Escape');
        await expect(
            agenda.getByRole('button', { name: new RegExp(nombre) }),
        ).toBeVisible();
    });

    test(`anotar, mover y cancelar, ${tamano}`, async ({ browser }) => {
        const page = await abrir(
            browser,
            tamano,
            `/agenda?dia=${miercolesSiguiente()}`,
        );
        const nombre = `Persona Nueva ${tamano}`;

        await page.getByRole('button', { name: 'Anotar a las 09:00' }).click();
        const anotar = page.getByRole('dialog', { name: 'Anotar una cita' });
        await anotar.getByLabel('Paciente', { exact: true }).fill(nombre);
        await expect(anotar.getByText('No hay fichas con eso.')).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(anotar.getByLabel('Nombre y apellido')).toHaveValue(
            nombre,
        );
        await anotar.getByLabel('Teléfono').fill('00000000');
        await page.keyboard.press('Enter');
        await expect(
            anotar.getByText('Ese teléfono ya tiene ficha.'),
        ).toBeVisible();
        await anotar
            .getByRole('button', { name: 'No, crear otra ficha' })
            .click();
        await expect(anotar).toBeHidden();
        await expect(page.getByText(/^Anotamos la cita/)).toBeVisible();

        const cita = page.getByRole('button', {
            name: new RegExp(`^09:00.*${nombre}`),
        });
        await cita.click();
        const panel = page.getByRole('dialog', { name: 'Cita' });
        await expect(
            panel.getByText('La reservó el odontólogo.'),
        ).toBeVisible();
        await page.goBack();
        await expect(panel).toBeHidden();
        await cita.click();
        await panel.getByRole('button', { name: 'Mover' }).click();
        await panel.getByRole('radio', { name: '10:30' }).check();
        await panel.getByRole('button', { name: /^Mover a/ }).click();
        await expect(panel.getByText('Movimos la cita.')).toBeVisible();
        await expect(
            panel.getByRole('link', { name: 'Avisar por WhatsApp' }),
        ).toHaveAttribute('href', /wa\.me/);
        await expect(
            panel.getByText(/La movió el odontólogo, de miércoles/),
        ).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();

        await page
            .getByRole('button', { name: new RegExp(`^10:30.*${nombre}`) })
            .click();
        await panel.getByRole('button', { name: 'Cancelar cita' }).click();
        await panel.getByRole('button', { name: 'Sí, cancelar' }).click();
        await expect(panel.getByText('Cancelamos la cita.')).toBeVisible();
        await expect(panel.getByRole('button', { name: 'Mover' })).toBeHidden();
        await panel.getByRole('button', { name: 'Cerrar' }).click();
        await expect(
            page.getByRole('button', { name: 'Anotar a las 10:30' }),
        ).toBeVisible();
    });
}

test('marcar al paciente de ahora y corregir', async ({ browser }) => {
    const page = await abrir(browser, 'computadora');
    const ahora = page.getByRole('region', { name: 'Quién viene' });
    await expect(ahora).toContainText('Paciente Ahora');
    await ahora.getByRole('button', { name: 'Atendida' }).click();
    await expect(ahora).not.toContainText('Paciente Ahora');

    const cita = page.locator('main').getByRole('button', {
        name: /Paciente Ahora/,
    });
    await expect(cita).toContainText('Atendida');
    await cita.click();
    const asistencia = page.getByRole('group', { name: 'Asistencia' });
    await asistencia.getByRole('button', { name: 'No asistió' }).click();
    await expect(
        page.getByText('El odontólogo marcó que no asistió'),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cita).toContainText('No asistió');
    await expect(cita).toBeFocused();
});

test('marcar una cita que ya pasó, celular', async ({ browser }) => {
    const page = await abrir(browser, 'celular');
    await page.getByText('Falta marcar 1 cita que ya pasó').click();
    await page
        .getByRole('listitem')
        .getByRole('button', { name: /Paciente Anterior.*Consulta/ })
        .last()
        .click();
    const panel = page.getByRole('dialog', { name: 'Cita' });
    await panel.getByRole('button', { name: 'Atendida' }).click();
    await expect(
        panel.getByText('El odontólogo la marcó como atendida'),
    ).toBeVisible();
    await panel.getByRole('button', { name: 'Cerrar' }).click();
    await expect(page.getByText('Falta marcar 1 cita')).toBeHidden();
});

test('la semana lleva al día y a la cita', async ({ browser }) => {
    const page = await abrir(browser, 'computadora');
    await page.getByRole('link', { name: 'Semana', exact: true }).click();
    await page.getByRole('link', { name: 'Semana siguiente' }).click();
    await page.getByRole('link', { name: /Paciente Dos/ }).click();
    const panel = page.getByRole('dialog', { name: 'Cita' });
    await expect(panel.getByText('Paciente Dos')).toBeVisible();
});
