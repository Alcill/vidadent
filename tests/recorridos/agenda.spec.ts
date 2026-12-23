import { expect, test } from '@playwright/test';

function lunesProximo(): string {
    const hoy = new Date(
        new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' }),
    );
    const dia = hoy.getUTCDay() || 7;
    hoy.setUTCDate(hoy.getUTCDate() + 8 - dia);

    return hoy.toISOString().slice(0, 10);
}

test('el odontólogo configura su agenda', async ({ page }) => {
    await page.goto('/ingresar');
    await page.getByLabel('Correo').fill('odontologo@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('password');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();

    await page.getByRole('link', { name: 'Horarios' }).click();
    const sabado = page.getByRole('group', { name: 'Sábado, tramo 1' });
    await expect(sabado.getByLabel('Hasta')).toHaveValue('12:00');
    await sabado.getByLabel('Hasta').selectOption('13:00');
    await expect(page.getByText('Tienes cambios sin guardar.')).toBeVisible();
    await page.getByRole('button', { name: 'Guardar horario' }).click();
    await expect(page.getByText('Guardamos tu horario.')).toBeVisible();
    await page.reload();
    await expect(sabado.getByLabel('Hasta')).toHaveValue('13:00');

    await page.getByRole('radio', { name: 'Un día' }).check();
    await page.getByLabel('Fecha').fill(lunesProximo());
    await page.getByLabel('Motivo, opcional').fill('Feriado');
    await page.getByRole('button', { name: 'Crear bloqueo' }).click();
    const aviso = page.getByRole('dialog');
    await expect(aviso).toContainText('Hay una cita reservada que choca');
    await expect(aviso).toContainText('Paciente Uno');
    await aviso.getByRole('button', { name: 'Volver sin guardar' }).click();
    await expect(aviso).toBeHidden();
    await expect(page.getByText('No tienes bloqueos próximos.')).toBeVisible();

    await page.getByRole('button', { name: 'Crear bloqueo' }).click();
    await aviso.getByRole('button', { name: 'Guardar igual' }).click();
    await expect(page.getByText('Creamos el bloqueo.')).toBeVisible();
    await expect(aviso).toBeHidden();
    await expect(page.getByText('Feriado', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Servicios' }).click();
    await page.getByRole('button', { name: 'Editar Limpieza' }).click();
    await page.getByLabel('Duración').selectOption('60');
    await expect(page.getByText('Las ya reservadas no cambian.')).toBeVisible();
    await page.getByLabel('Precio en Bs, opcional').fill('150,50');
    await page.getByRole('button', { name: 'Guardar servicio' }).click();
    await expect(page.getByText('1 h, Bs 150,50, activo')).toBeVisible();
});
