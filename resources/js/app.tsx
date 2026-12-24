import { createInertiaApp } from '@inertiajs/react';

const nombre = import.meta.env.VITE_APP_NAME || 'Vidadent';

void createInertiaApp({
    title: (titulo) => (titulo ? `${titulo}, ${nombre}` : nombre),
    strictMode: true,
    progress: { color: '#ffffff' },
});
