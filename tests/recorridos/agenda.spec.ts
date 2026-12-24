import { expect, test } from '@playwright/test';
import { ingresar, semanaQueViene } from './apoyo';

test('el odontólogo configura su agenda', async ({ page }) => {
    await ingresar(page, 'odontologo@example.com', 'password');
    await expect(page.getByRole('heading', { name: /^Hoy, / })).toBeVisible();

    await page.getByRole('link', { name: 'Ajustes' }).click();
    const sabado = page.getByRole('group', { name: 'Sábado, tramo 1' });
    await expect(sabado.getByLabel('Hasta')).toHaveValue('12:00');
    await sabado.getByLabel('Hasta').selectOption('13:00');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Horario guardado.')).toBeVisible();
    await page.reload();
    await expect(sabado.getByLabel('Hasta')).toHaveValue('13:00');

    await page.getByRole('link', { name: 'Bloqueos' }).click();
    await page.getByRole('button', { name: 'Un día' }).click();
    await page.getByLabel('Día', { exact: true }).fill(semanaQueViene(1));
    await page.getByLabel('Motivo, opcional').fill('Feriado');
    await page.getByRole('button', { name: 'Bloquear' }).click();
    const aviso = page.getByRole('dialog');
    await expect(aviso).toContainText('Choca con una cita');
    await expect(aviso).toContainText('Paciente Uno');
    await aviso.getByRole('button', { name: 'Volver' }).click();
    await expect(aviso).toBeHidden();
    await expect(
        page.getByRole('list', { name: 'Bloqueos próximos' }),
    ).toBeHidden();

    await page.getByRole('button', { name: 'Bloquear' }).click();
    await aviso.getByRole('button', { name: 'Guardar igual' }).click();
    await expect(aviso).toBeHidden();
    await expect(
        page
            .getByRole('list', { name: 'Bloqueos próximos' })
            .getByText('Feriado'),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Servicios' }).click();
    await page.getByRole('button', { name: 'Editar Limpieza' }).click();
    await page.getByLabel('Duración').selectOption('60');
    await page.getByLabel('Precio en Bs, opcional').fill('150,50');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('1 h, Bs 150,50')).toBeVisible();
});
