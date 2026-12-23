import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

type Props = { titulo: string; children: ReactNode };

export default function TituloEnColumna({ titulo, children }: Props) {
    return (
        <>
            <Head title={titulo} />
            <h1 className="font-titular text-5xl leading-[0.95] tracking-[-0.04em] lg:text-6xl xl:text-7xl">
                {titulo}
            </h1>
            <p className="mt-3 max-w-prose text-lg text-niebla lg:mt-6">
                {children}
            </p>
        </>
    );
}
