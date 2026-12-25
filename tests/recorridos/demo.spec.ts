import { expect, test } from '@playwright/test';
import { celularNuevo, ingresar, llenarDatos, verLista } from './apoyo';
import { textoDelCorreo } from './correos';

const direccion = process.env.DIRECCION_DEMO ?? '';

test('desde el celular, portada, reserva y agenda', async ({
    page,
    request,
}) => {
    const letras = Array.from(String(Date.now()), (n) => 'abcdefghij'[+n]);
    const nombre = `Paciente ${letras.join('')}`;
    const fallos: string[] = [];
    page.on('requestfailed', (pedido) => fallos.push(pedido.url()));
    page.on('request', (pedido) => {
        if (/^https?:/.test(pedido.url())) {
            expect(pedido.url()).toContain(direccion);
        }
    });

    await page.goto('/');
    await expect(
        page.getByRole('link', { name: 'Agendar cita' }).first(),
    ).toBeVisible();

    await page.goto('/reservar');
    await page.locator('a.dia').last().click();
    await page.getByRole('link', { name: 'Continuar', exact: true }).click();
    await llenarDatos(page, nombre, celularNuevo());
    await verLista(page);

    const aviso = await textoDelCorreo(
        request,
        'odontologo@example.com',
        'Nueva cita',
        nombre,
    );
    expect(aviso).toContain(nombre);
    const enlace = aviso.match(/http:\/\/[^\s)]+\/agenda\?[^\s)]+/)![0];
    expect(enlace).toContain(direccion);

    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();
    await page.goto(enlace);
    await expect(
        page.getByRole('region', { name: 'Cita elegida' }),
    ).toContainText(nombre);

    const perdida = await page.goto('/no-existe');
    expect(perdida?.status()).toBe(404);
    expect(fallos).toEqual([]);
});
