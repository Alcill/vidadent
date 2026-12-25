import { createInertiaApp } from '@inertiajs/react';
import { vigilarRetroceso } from '@/lib/salir';

const nombre = import.meta.env.VITE_APP_NAME || 'Vidadent';

vigilarRetroceso();

void createInertiaApp({
    title: (titulo) => (titulo ? `${titulo}, ${nombre}` : nombre),
    strictMode: true,
    progress: { color: '#ffffff' },
});
