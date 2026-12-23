import { usePage } from '@inertiajs/react';
import Titulo from '@/components/Titulo';

export default function Agenda() {
    const { usuario } = usePage().props;

    return (
        <>
            <Titulo titulo="Agenda" />
            <p className="mt-6 text-xl font-medium">Hola, {usuario?.nombre}.</p>
            <p className="mt-2 max-w-prose text-tinta-suave">
                La agenda todavía no está lista. Cuando llegue, verás aquí las
                citas por día y por semana.
            </p>
        </>
    );
}
