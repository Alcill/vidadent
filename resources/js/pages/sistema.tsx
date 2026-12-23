import { usePage } from '@inertiajs/react';
import Titulo from '@/components/Titulo';

export default function Sistema() {
    const { usuario } = usePage().props;

    return (
        <>
            <Titulo titulo="Sistema" />
            <p className="mt-6 text-xl font-medium">Hola, {usuario?.nombre}.</p>
            <p className="mt-2 max-w-prose text-tinta-suave">
                El estado del sistema y la gestión de cuentas todavía no están
                listos. Llegan más adelante.
            </p>
        </>
    );
}
