import { usePage } from '@inertiajs/react';
import Titulo from '@/components/Titulo';
import MarcoPanel from '@/layouts/MarcoPanel';

export default function Sistema() {
    const { usuario } = usePage().props;

    return (
        <MarcoPanel lado={<Titulo>Sistema</Titulo>}>
            <div className="grid flex-1 content-center gap-3 py-8">
                <p className="text-4xl font-medium tracking-[-0.03em] break-words lg:text-6xl">
                    {usuario?.nombre}
                </p>
                <p className="text-xl text-suave lg:text-2xl">
                    Esta parte todavía no está lista.
                </p>
            </div>
        </MarcoPanel>
    );
}
