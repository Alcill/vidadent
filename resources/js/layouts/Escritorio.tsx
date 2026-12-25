import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import Menu from '@/components/Menu';
import { Logo } from '@/layouts/Marco';
import { inicio } from '@/routes';

type Props = { className: string; children: ReactNode };

export default function Escritorio({ className, children }: Props) {
    return (
        <div className="escritorio con-barra">
            <header className="marco-barra">
                <Logo url={inicio.url()} />
                <Menu />
            </header>
            <Avisos />
            <main className={className}>{children}</main>
        </div>
    );
}
