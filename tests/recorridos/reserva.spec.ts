import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import {
    celularNuevo,
    llenarDatos,
    nombresDeTamano,
    reiniciarLimites,
    tamanos,
    verLista,
} from './apoyo';
import { textoDelCorreo } from './correos';

const horaGrande = (page: Page) => page.locator('.hora-gigante');

const horas = (page: Page) => page.locator('main section li a');

test.beforeEach(reiniciarLimites);

async function elegirDia(page: Page): Promise<string> {
    // El sábado se llena antes
    const enlaces = await page
        .locator('a.dia')
        .evaluateAll((dias) => dias.map((dia) => dia.getAttribute('href')!));
    const ultimo = enlaces.findLast((enlace) => {
        const dia = new URL(enlace, 'http://localhost').searchParams.get('dia');

        return new Date(`${dia}T00:00:00Z`).getUTCDay() !== 6;
    })!;
    await page.locator(`a.dia[href="${ultimo}"]`).click();
    await expect(
        page.getByRole('link', { name: 'Continuar', exact: true }),
    ).toBeVisible();

    return (await horaGrande(page).textContent())!;
}

for (const tamano of nombresDeTamano) {
    test.describe(tamano, () => {
        test.use(tamanos[tamano]);

        test('agendar con lo más pronto y cancelar', async ({ page }) => {
            const numero = celularNuevo();

            await page.goto('/');
            await page.getByRole('link', { name: 'Agendar cita' }).click();
            await page.getByRole('link', { name: 'Limpieza' }).click();
            await expect(
                page.getByRole('link', { name: 'Limpieza' }),
            ).toHaveAttribute('aria-current', 'true');
            await page.getByRole('link', { name: /^Lo más pronto/ }).click();
            await llenarDatos(page, 'Persona de Prueba', numero);

            await verLista(page);
            await expect(
                page.getByText('Persona de Prueba, Limpieza'),
            ).toBeVisible();
            expect(page.url()).not.toContain(numero);
            const whatsapp = page.getByRole('link', {
                name: 'Enviar a mi WhatsApp',
            });
            await expect(whatsapp).toHaveAttribute('href', /wa\.me/);
            expect(
                decodeURIComponent((await whatsapp.getAttribute('href'))!),
            ).toContain('/cita/');
        });

        test('agendar con día, Continuar, dos datos y Agendar', async ({
            page,
        }) => {
            await page.goto('/reservar');
            const hora = await elegirDia(page);
            await page
                .getByRole('link', { name: 'Continuar', exact: true })
                .click();
            await llenarDatos(page, 'Persona de Prueba', celularNuevo());
            await verLista(page);
            await expect(horaGrande(page)).toHaveText(hora);

            await page.getByRole('link', { name: 'Ver mi cita' }).click();
            await expect(
                page.getByRole('heading', { name: 'Tu cita' }),
            ).toBeVisible();
            await page
                .getByRole('button', { name: 'Cancelar la cita de Consulta' })
                .click();
            await expect(page.getByText('¿Cancelar esta cita?')).toBeFocused();
            await page.getByRole('button', { name: 'Sí, cancelar' }).click();
            await expect(
                page.getByRole('status').filter({ hasText: /cancel/i }),
            ).toBeVisible();
            await expect(
                page.getByRole('button', { name: /^Cancelar la cita/ }),
            ).toBeHidden();
        });

        test('atrás vuelve un paso y recargar no pierde nada', async ({
            page,
        }) => {
            await page.goto('/reservar');
            await page.getByRole('link', { name: 'Limpieza' }).click();
            await expect(page).toHaveURL(/servicio=/);
            await page.reload();
            await expect(
                page.getByRole('link', { name: 'Limpieza' }),
            ).toHaveAttribute('aria-current', 'true');

            const sugerida = await elegirDia(page);
            await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
            await page.reload();
            await expect(horaGrande(page)).toHaveText(sugerida);

            await page.getByRole('link', { name: 'Otra hora' }).click();
            await expect(horas(page).first()).toBeVisible();
            await page.reload();
            const otra = horas(page).filter({ hasNotText: sugerida }).last();
            const hora = (await otra.textContent())!;
            await otra.click();

            const dato = page.getByText(`${hora}, Limpieza`);
            await expect(dato).toBeVisible();
            const numero = celularNuevo();
            await page.getByLabel('Nombre').fill('Persona de Prueba');
            await page.getByLabel('Celular').fill(numero);
            await page.reload();
            await expect(dato).toBeVisible();

            await page.goBack();
            await expect(horas(page).first()).toBeVisible();
            await page.goBack();
            await expect(horaGrande(page)).toHaveText(sugerida);
            await page.goBack();
            await expect(
                page.getByRole('heading', { name: 'Elige el día' }),
            ).toBeVisible();
            await page.goForward();
            await page.goForward();
            await page.goForward();
            await expect(dato).toBeVisible();

            await llenarDatos(page, 'Persona de Prueba', numero);
            await verLista(page);
            await expect(horaGrande(page)).toHaveText(hora);
            await page.reload();
            await verLista(page);
        });
    });
}

test('si la hora se ocupa, propone otra y conserva los datos', async ({
    page,
    browser,
}) => {
    await page.goto('/reservar');
    const hora = await elegirDia(page);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await page.getByLabel('Nombre').fill('Persona Lenta');
    await page.getByLabel('Celular').fill(celularNuevo());

    const otra = await (await browser.newContext()).newPage();
    await otra.goto(page.url());
    await llenarDatos(otra, 'Persona Rápida', celularNuevo());
    await verLista(otra);

    await page.getByRole('button', { name: 'Agendar', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(horaGrande(page)).not.toHaveText(hora);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await expect(page.getByLabel('Nombre')).toHaveValue('Persona Lenta');
    await page.getByRole('button', { name: 'Agendar', exact: true }).click();
    await verLista(page);
});

test('dos toques seguidos dejan una sola cita', async ({ page }) => {
    const numero = celularNuevo();
    await page.goto('/reservar');
    await elegirDia(page);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await page.getByLabel('Nombre').fill('Persona de Prueba');
    await page.getByLabel('Celular').fill(numero);
    await page
        .getByRole('button', { name: 'Agendar', exact: true })
        .evaluate((boton: HTMLButtonElement) => {
            boton.click();
            boton.click();
        });
    await verLista(page);

    await page.goto('/reservar');
    await elegirDia(page);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await llenarDatos(page, 'Persona de Prueba', numero);
    await verLista(page);

    await page.goto('/reservar');
    await elegirDia(page);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await llenarDatos(page, 'Persona de Prueba', numero);
    await expect(page.getByRole('alert')).toContainText(
        'Ese celular ya tiene 2 citas.',
    );
});

test('un dato que falta se dice en su campo', async ({ page }) => {
    await page.goto('/reservar');
    await elegirDia(page);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await page.getByRole('button', { name: 'Agendar', exact: true }).click();
    await expect(page.getByLabel('Nombre')).toBeFocused();
    await expect(page.getByLabel('Nombre')).toHaveAttribute(
        'aria-invalid',
        'true',
    );
});

test('el teclado recorre los días', async ({ page }) => {
    await page.goto('/reservar');
    const dias = page.locator('a.dia');
    await dias.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(dias.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('con cuenta la cita queda en Mis citas', async ({ page, request }) => {
    const email = `cuenta-${Date.now()}@example.com`;

    await page.goto('/registro');
    await page.getByLabel('Nombre').fill('Persona de Prueba');
    await page.getByLabel('Correo').fill(email);
    await page.getByLabel('Celular').fill(celularNuevo());
    await page
        .getByLabel('Contraseña', { exact: true })
        .fill('clave-de-prueba');
    await page.getByLabel('Repite la contraseña').fill('clave-de-prueba');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(
        page.getByRole('heading', { name: 'Revisa tu correo' }),
    ).toBeVisible();
    const verificar = await textoDelCorreo(
        request,
        email,
        'Verifica tu correo',
    );
    await page.goto(
        verificar.match(
            /http:\/\/localhost:8100\/verificar-correo\/[^\s)]+/,
        )![0],
    );

    await page.goto('/reservar');
    await elegirDia(page);
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await expect(page.getByText('Persona de Prueba')).toBeVisible();
    await page.getByRole('button', { name: 'Agendar', exact: true }).click();
    await verLista(page);

    const aviso = await textoDelCorreo(
        request,
        email,
        'Tu cita está reservada',
    );
    expect(aviso).toMatch(/http:\/\/localhost:8100\/cita\//);

    await page.goto('/mis-citas');
    await page
        .getByRole('button', { name: 'Cancelar la cita de Consulta' })
        .click();
    await page.getByRole('button', { name: 'Sí, cancelar' }).click();
    await expect(page.getByText('No tienes citas.')).toBeVisible();
    await textoDelCorreo(request, email, 'Cancelamos tu cita');
});
