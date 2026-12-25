import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import { Logo } from '@/layouts/Marco';

type Props = { titulo: string; pie?: ReactNode; children: ReactNode };

export default function MarcoCuenta({ titulo, pie, children }: Props) {
    return (
        <div className="escritorio acceso">
            <Head title={titulo} />
            <header className="acceso-logo">
                <Logo />
            </header>
            <main className="vidrio acceso-panel">
                <Avisos />
                <h1 className="acceso-titulo">{titulo}</h1>
                {children}
                {pie && <div className="acceso-pie">{pie}</div>}
            </main>
        </div>
    );
}
