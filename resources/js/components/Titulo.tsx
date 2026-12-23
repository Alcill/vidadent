import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

type Props = { titulo: string; children?: ReactNode };

export default function Titulo({ titulo, children }: Props) {
    return (
        <>
            <Head title={titulo} />
            <h1 className="text-3xl font-semibold tracking-tight">{titulo}</h1>
            {children && (
                <p className="mt-2 max-w-prose text-tinta-suave">{children}</p>
            )}
        </>
    );
}
