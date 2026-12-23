import { usePage } from '@inertiajs/react';
import Titulo from '@/components/Titulo';

export default function MisCitas() {
    const { usuario } = usePage().props;

    return (
        <>
            <Titulo titulo="Mis citas" />
            <p className="mt-6 text-xl font-medium">Hola, {usuario?.nombre}.</p>
            <p className="mt-2 max-w-prose text-tinta-suave">
                Todavía no puedes reservar desde aquí. Esa parte llega más
                adelante, y tus citas aparecerán en esta página.
            </p>
        </>
    );
}
