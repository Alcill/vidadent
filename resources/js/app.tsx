import { createInertiaApp } from '@inertiajs/react';
import CuentaLayout from '@/layouts/CuentaLayout';
import PanelLayout from '@/layouts/PanelLayout';

const nombre = import.meta.env.VITE_APP_NAME || 'Vidadent';

const sinMarco = [
    'portada',
    'error',
    'reservar',
    'reserva-lista',
    'cita',
    'agenda',
    'agenda-semana',
    'horarios',
    'servicios',
];
const conPanel = ['mis-citas', 'sistema', 'mi-cuenta', 'doble-factor'];

void createInertiaApp({
    title: (titulo) => (titulo ? `${titulo}, ${nombre}` : nombre),
    layout: (pagina) => {
        if (sinMarco.includes(pagina)) {
            return null;
        }

        return conPanel.includes(pagina) ? PanelLayout : CuentaLayout;
    },
    strictMode: true,
    progress: { color: '#2b4bf2' },
});
