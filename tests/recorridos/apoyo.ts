import { execFileSync } from 'node:child_process';
import { devices, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { ambiente } from '../../playwright.config';

const { defaultBrowserType: _, ...celular } = devices['Pixel 7'];

export const tamanos = {
    computadora: {
        viewport: { width: 1440, height: 900 },
        isMobile: false,
        hasTouch: false,
    },
    celular,
};

export const nombresDeTamano = ['computadora', 'celular'] as const;

export type Tamano = keyof typeof tamanos;

export function artisan(...orden: string[]) {
    execFileSync('php', ['artisan', ...orden], {
        env: { ...process.env, ...ambiente },
    });
}

export const reiniciarLimites = () => artisan('cache:clear');

let ultimo = Number(String(Date.now()).slice(-5));

export function celularNuevo(): string {
    ultimo = (ultimo + 1) % 100_000;

    return `000${String(ultimo).padStart(5, '0')}`;
}

export function enDias(dias: number): string {
    const fecha = new Date(
        new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' }),
    );
    fecha.setUTCDate(fecha.getUTCDate() + dias);

    return fecha.toISOString().slice(0, 10);
}

export function semanaQueViene(diaDeLaSemana: number, semanas = 1): string {
    const hoy = new Date(`${enDias(0)}T00:00:00Z`).getUTCDay() || 7;

    return enDias(diaDeLaSemana - hoy + 7 * semanas);
}

export async function ingresar(page: Page, email: string, clave: string) {
    await page.goto('/ingresar');
    await page.getByLabel('Correo').fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill(clave);
    await page.getByRole('button', { name: 'Ingresar' }).click();
}

export async function llenarDatos(page: Page, nombre: string, numero: string) {
    await page.getByLabel('Nombre').fill(nombre);
    await page.getByLabel('Celular').fill(numero);
    await page.getByRole('button', { name: 'Agendar', exact: true }).click();
}

export async function verLista(page: Page) {
    await expect(
        page.getByRole('heading', { name: 'Cita agendada' }),
    ).toBeVisible();
}

const MESES = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
];

export async function elegirDia(page: Page, fecha: string) {
    const [ano, mes, dia] = fecha.split('-').map(Number);
    const nombre = `${MESES[mes - 1]} ${ano}`;
    const titulo = page.getByRole('heading', { name: /^[A-Z][a-z]+ \d{4}$/ });

    while ((await titulo.textContent()) !== nombre) {
        await page.getByRole('button', { name: 'Mes siguiente' }).click();
    }

    await page
        .getByRole('table')
        .getByRole('button', {
            name: new RegExp(
                `^\\S+ ${dia} de ${nombre.toLowerCase().replace(' ', ' de ')}`,
            ),
        })
        .click();
}
