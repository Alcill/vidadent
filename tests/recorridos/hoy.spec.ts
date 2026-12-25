import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { artisan, ingresar, semanaQueViene } from './apoyo';

let sesion: Awaited<ReturnType<BrowserContext['storageState']>>;

const php = (codigo: string) =>
    artisan(
        'tinker',
        `--execute=$o = App\\Models\\Odontologo::sole(); ${codigo}`,
    );

const miercoles = (tramos: [string, string][]) =>
    php(
        `$o->horarios()->where('dia', 3)->delete(); ${tramos
            .map(
                ([desde, hasta]) =>
                    `$o->horarios()->create(['dia' => 3, 'desde' => '${desde}', 'hasta' => '${hasta}']);`,
            )
            .join(' ')}`,
    );

const citaEl = (dia: string, hora: string, nombre: string) =>
    `App\\Models\\Cita::factory()->para($o, '${dia} ${hora}')->create(['paciente_id' => App\\Models\\Paciente::factory()->create(['nombre' => '${nombre}'])->id, 'servicio_id' => App\\Models\\Servicio::first()->id]);`;

test.beforeAll(async ({ browser }) => {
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

test.beforeEach(async ({ context, page }) => {
    await context.addCookies(sesion.cookies);
    await page.setViewportSize({ width: 1440, height: 900 });
});

test.afterAll(() =>
    miercoles([
        ['08:00', '12:00'],
        ['14:00', '20:00'],
    ]),
);

const elegida = (page: Page) =>
    page.getByRole('region', { name: 'Cita elegida' });
const franja = (page: Page) =>
    page.getByRole('region', { name: 'El día', exact: true });

test('lo que ya pasó se abre desde la franja, no en la lista', async ({
    page,
}) => {
    await page.goto('/agenda');
    const lista = page.getByRole('list', { name: 'Citas del día' });
    await expect(lista).toContainText('Paciente Ahora');
    await expect(lista).not.toContainText('Paciente Anterior');
    await franja(page)
        .getByRole('link', { name: /Paciente Anterior/ })
        .click();
    await expect(elegida(page)).toContainText('Paciente Anterior');
    await expect(elegida(page)).toContainText('Ya pasó');
});

test('al pasar la hora, la lista avanza y la elegida se queda', async ({
    page,
}) => {
    await page.goto('/agenda');
    const lista = page.getByRole('list', { name: 'Citas del día' });
    await lista.getByRole('link', { name: /Paciente Ahora/ }).click();
    await expect(page).toHaveURL(/cita=/);
    await page.route('**/agenda?*', async (ruta) => {
        const respuesta = await ruta.fetch();
        const pagina = await respuesta.json();
        pagina.props.ahora.minuto += 45;
        pagina.props.proximas = [];
        await ruta.fulfill({ response: respuesta, json: pagina });
    });
    await expect(lista.getByText('Paciente Ahora')).toBeHidden({
        timeout: 40_000,
    });
    await expect(elegida(page)).toContainText('Paciente Ahora');
    await expect(elegida(page)).toContainText('Ya pasó');
});

test('el más de la franja lleva el día y la hora', async ({ page }) => {
    const dia = semanaQueViene(4, 3);
    await page.goto(`/agenda?dia=${dia}`);
    await expect(franja(page).getByRole('link')).toHaveCount(20);
    await franja(page)
        .getByRole('link', { name: 'Agendar a las 15:30' })
        .click();
    await expect(page).toHaveURL(new RegExp(`dia=${dia}`));
    await expect(page).toHaveURL(/hora=15(:|%3A)30/);
});

test('una cita nueva no cierra Más ni cambia al paciente', async ({ page }) => {
    const dia = semanaQueViene(4, 4);
    php(citaEl(dia, '09:00', 'Paciente Quieto'));
    await page.goto(`/agenda?dia=${dia}`);
    await expect(elegida(page)).toContainText('Paciente Quieto');
    await elegida(page).getByRole('button', { name: 'Más' }).click();
    php(citaEl(dia, '08:00', 'Paciente Primero'));
    await expect(
        page
            .getByRole('list', { name: 'Citas del día' })
            .getByText('Paciente Primero'),
    ).toBeVisible({ timeout: 40_000 });
    await expect(elegida(page)).toContainText('Paciente Quieto');
    await expect(
        elegida(page).getByRole('button', { name: 'Menos' }),
    ).toBeVisible();
});

test('la franja sigue los tramos de cada día', async ({ page }) => {
    const dia = semanaQueViene(3, 5);
    const libres = franja(page).getByRole('link', { name: /^Agendar/ });
    const ancho = async (nombre: RegExp) =>
        (await franja(page).getByRole('link', { name: nombre }).boundingBox())!
            .width;

    miercoles([
        ['08:30', '12:30'],
        ['15:00', '20:00'],
    ]);
    php(citaEl(dia, '13:00', 'Paciente Fuera'));
    await page.goto(`/agenda?dia=${dia}`);
    await expect(libres).toHaveCount(18);
    await expect(
        franja(page).getByRole('link', { name: /^13:00, Paciente Fuera/ }),
    ).toBeVisible();
    expect(await ancho(/a las 08:30/)).toBeCloseTo(
        await ancho(/a las 19:30/),
        0,
    );

    miercoles([['09:00', '13:00']]);
    await page.reload();
    await expect(libres).toHaveCount(8);

    miercoles([]);
    await page.goto(`/agenda?dia=${semanaQueViene(3, 6)}`);
    await expect(page.getByText('Cerrado', { exact: true })).toBeVisible();
    await expect(
        page.getByRole('region', { name: 'El día, cerrado' }),
    ).toBeVisible();
});

test('una mañana entera solo con el teclado', async ({ page }) => {
    await page.goto('/agenda');
    const irA = async (nombre: string | RegExp, papel: 'link' | 'button') => {
        const destino = page
            .getByRole(papel, { name: nombre })
            .filter({ visible: true })
            .first();

        for (let i = 0; i < 90; i++) {
            if (await destino.evaluate((e) => e === document.activeElement)) {
                const { ancho, estilo } = await destino.evaluate((e) => ({
                    ancho: parseFloat(getComputedStyle(e).outlineWidth),
                    estilo: getComputedStyle(e).outlineStyle,
                }));
                expect(estilo).not.toBe('none');
                expect(ancho).toBeGreaterThanOrEqual(2);

                return;
            }

            await page.keyboard.press('Tab');
        }

        throw new Error(`No se llega a ${nombre} con el teclado`);
    };

    await irA(/Paciente Ahora/, 'link');
    await page.keyboard.press('Enter');
    await expect(elegida(page)).toContainText('Paciente Ahora');
    await page.reload();
    await irA('Ya vino', 'button');
    await page.keyboard.press('Enter');
    await expect(elegida(page)).toContainText('Ya vino');
    await irA('Corregir', 'button');
    await page.reload();
    await irA('Semana', 'link');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/semana/);
    await page.reload();
    await irA('Ajustes', 'link');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/horarios/);
    await page.reload();
    await irA(/^Lunes, tramo 1/, 'button');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Desde')).toBeFocused();
    await page.keyboard.press('Escape');
    await irA('Agregar tramo, sábado', 'button');
});

test('la semana con domingo entra entera', async ({ page }) => {
    const domingo = semanaQueViene(7, 6);
    php(
        `$o->horarios()->create(['dia' => 7, 'desde' => '08:00', 'hasta' => '12:00']); ${citaEl(domingo, '09:00', 'Maximiliano Santisteban')}`,
    );
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(`/agenda/semana?dia=${domingo}`);
    const cita = page.getByRole('link', { name: /Maximiliano Santisteban/ });
    await expect(cita).toBeVisible();
    await expect(page.locator('.grilla-dias a')).toHaveCount(7);

    const { x, width } = (await cita.boundingBox())!;
    expect(x + width).toBeLessThanOrEqual(1366);
    const sobra = await page.evaluate(() =>
        ['html', '.grilla-baja'].map((selector) => {
            const caja = document.querySelector(selector)!;

            return caja.scrollWidth - caja.clientWidth;
        }),
    );
    expect(sobra).toEqual([0, 0]);
    php(`$o->horarios()->where('dia', 7)->delete();`);
});

const LARGO = 'Rehabilitación y estética dental';
const PACIENTES = [
    'Hugo Salazar Suárez',
    'Carlos Mamani Quispe',
    'Guadalupe Villarroel Montaño',
    'Ana Paz',
    'Fernando Gutiérrez Camacho',
    'Rosario Choque Mendoza',
    'Alejandra Fernández Balderrama',
];

const citasLargas = (dia: string, estado: string) =>
    PACIENTES.map(
        (nombre, i) =>
            `App\\Models\\Cita::factory()->para($o, '${dia} ${String(8 + i).padStart(2, '0')}:00')->create(['paciente_id' => App\\Models\\Paciente::factory()->create(['nombre' => '${nombre}'])->id, 'servicio_id' => $s->id, 'estado' => '${estado}']);`,
    ).join(' ');

test.describe('con un servicio largo', () => {
    const futuro = semanaQueViene(2, 6);
    const bloqueado = semanaQueViene(4, 6);
    const pasado = semanaQueViene(2, -1);
    const sinMarcar = semanaQueViene(3, -1);

    test.beforeAll(() =>
        php(
            `$s = App\\Models\\Servicio::factory()->create(['nombre' => '${LARGO}']); ${citasLargas(futuro, 'reservada')} ${citasLargas(futuro, 'cancelada')} ${citasLargas(bloqueado, 'reservada')} ${citasLargas(pasado, 'atendida')} ${citasLargas(sinMarcar, 'reservada')} $o->bloqueos()->create(['inicio' => App\\Support\\Fecha::dia('${bloqueado}'), 'fin' => App\\Support\\Fecha::dia('${bloqueado}')->addDay()]);`,
        ),
    );

    test.afterAll(() =>
        php(
            `$s = App\\Models\\Servicio::where('nombre', '${LARGO}')->sole(); App\\Models\\Cita::where('servicio_id', $s->id)->delete(); $s->delete(); $o->bloqueos()->where('inicio', App\\Support\\Fecha::dia('${bloqueado}'))->delete();`,
        ),
    );

    for (const [width, height] of [
        [1366, 768],
        [1440, 900],
        [1920, 1080],
    ]) {
        test(`el nombre se lee entero a ${width}`, async ({ page }) => {
            await page.setViewportSize({ width, height });
            const lista = page.getByRole('list', { name: 'Citas del día' });

            const seLeen = async () => {
                await page.evaluate(() => document.fonts.ready);

                for (const paciente of PACIENTES) {
                    const fila = lista
                        .getByRole('link', { name: new RegExp(paciente) })
                        .first();
                    await expect(fila).toContainText(LARGO);
                    const medida = await fila.evaluate((e) => {
                        const nombre = e.querySelector('.fila-nombre')!;
                        const servicio = e.querySelector('.fila-servicio')!;
                        const caja = e.getBoundingClientRect();
                        const partes = [...e.children].map((parte) =>
                            parte.getBoundingClientRect(),
                        );

                        return {
                            nombre:
                                nombre.scrollWidth <= nombre.clientWidth &&
                                nombre.scrollHeight < nombre.clientHeight * 1.5,
                            servicio: servicio.clientWidth,
                            dentro: partes.every(
                                ({ top, bottom }) =>
                                    top >= caja.top - 1 &&
                                    bottom <= caja.bottom + 1,
                            ),
                        };
                    });
                    expect(medida.nombre, paciente).toBe(true);
                    expect(medida.dentro, paciente).toBe(true);
                    expect(medida.servicio, paciente).toBeGreaterThan(150);
                }

                const baja = await page.evaluate(
                    () =>
                        document.documentElement.scrollHeight -
                        window.innerHeight,
                );
                expect(baja).toBeLessThanOrEqual(0);
            };

            await page.goto(`/agenda?dia=${futuro}`);
            await seLeen();
            await page.getByRole('button', { name: /^Canceladas/ }).click();
            await seLeen();
            await page.getByRole('button', { name: /^Por resolver/ }).click();
            await seLeen();
            await page.goto(`/agenda?dia=${pasado}`);
            await seLeen();
            await page.getByRole('button', { name: /^Falta marcar/ }).click();
            await seLeen();
        });
    }
});

test('un servicio corto sigue al lado del nombre', async ({ page }) => {
    const dia = semanaQueViene(1, 6);
    php(citaEl(dia, '09:00', 'Hugo Salazar Suárez'));
    await page.goto(`/agenda?dia=${dia}`);
    const fila = page
        .getByRole('list', { name: 'Citas del día' })
        .getByRole('link', { name: /Hugo Salazar/ });
    const nombre = (await fila.locator('.fila-nombre').boundingBox())!;
    const servicio = (await fila.locator('.fila-servicio').boundingBox())!;
    expect(servicio.x).toBeGreaterThanOrEqual(nombre.x + nombre.width);
    expect(
        Math.abs(
            servicio.y + servicio.height / 2 - nombre.y - nombre.height / 2,
        ),
    ).toBeLessThan(2);
});
