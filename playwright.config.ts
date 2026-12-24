import { defineConfig, devices } from '@playwright/test';

const direccion = 'http://localhost:8100';

export const ambiente = {
    APP_ENV: 'recorridos',
    APP_URL: direccion,
    CONSULTORIO_TELEFONO: '',
    CONSULTORIO_WHATSAPP: '',
    CONSULTORIO_DIRECCION: '',
    MARCA_CARPETA: 'storage/framework/testing/marca-recorridos',
    DB_DATABASE: 'vidadent_recorridos',
    REDIS_DB: '12',
    REDIS_CACHE_DB: '13',
};

export default defineConfig({
    testDir: 'tests/recorridos',
    workers: 1,
    timeout: 60_000,
    expect: { timeout: 15_000 },
    reporter: 'list',
    use: {
        ...devices['Pixel 7'],
        baseURL: direccion,
        locale: 'es-BO',
        screenshot: 'only-on-failure',
    },
    webServer: {
        command:
            'php artisan migrate --force && php artisan migrate:fresh --force && php artisan tinker --execute="require base_path(\'tests/recorridos/preparar.php\');" && php artisan serve --no-reload --host=127.0.0.1 --port=8100',
        url: `${direccion}/up`,
        timeout: 60_000,
        env: ambiente,
    },
});
