import { expect, test } from '@playwright/test';
import { elegirDia, ingresar, semanaQueViene } from './apoyo';

test('el odontólogo configura su agenda', async ({ page }) => {
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();

    await page.getByRole('link', { name: 'Ajustes' }).click();
    const cierre = page.getByRole('slider', { name: 'Sábado, cierra' });
    await expect(cierre).toHaveAttribute('aria-valuetext', '12:00');
    await page.getByRole('button', { name: /^Sábado, 08:00/ }).click();
    await page
        .getByRole('dialog', { name: 'Sábado' })
        .getByLabel('Hasta')
        .selectOption('13:00');
    await page.getByRole('button', { name: 'Listo' }).click();
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Horario guardado.')).toBeVisible();
    await page.reload();
    await expect(cierre).toHaveAttribute('aria-valuetext', '13:00');

    await page.getByRole('link', { name: 'Bloqueos' }).click();
    await elegirDia(page, semanaQueViene(1));
    await page.getByLabel('Motivo, opcional').fill('Feriado');
    await page.getByRole('button', { name: 'Bloquear el día' }).click();
    const aviso = page.getByRole('dialog');
    const lista = page.getByRole('list', { name: 'Bloqueados' });
    await expect(aviso).toContainText('Choca con una cita');
    await expect(aviso).toContainText('Paciente Uno');
    await aviso.getByRole('button', { name: 'Volver' }).click();
    await expect(aviso).toBeHidden();
    await expect(lista).toBeHidden();

    await page.getByRole('button', { name: 'Bloquear el día' }).click();
    await aviso.getByRole('button', { name: 'Guardar igual' }).click();
    await expect(aviso).toBeHidden();
    await expect(lista.getByText('Feriado')).toBeVisible();

    await page.getByRole('link', { name: 'Servicios' }).click();
    const tiempo = page.getByRole('group', { name: 'Tiempo, Limpieza' });
    await tiempo.getByRole('button', { name: /^Más tiempo/ }).click();
    await expect(
        tiempo.getByText('1 h', { exact: true }).first(),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Editar Limpieza' }).click();
    await page.getByLabel('Precio en Bs, opcional').fill('150,50');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Bs 150,50')).toBeVisible();
    await page.reload();
    await expect(
        tiempo.getByText('1 h', { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText('Bs 150,50')).toBeVisible();
});
