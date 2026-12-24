import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import { cn } from '@/lib/utils';
import { portada } from '@/routes';

type Props = {
    lado: ReactNode;
    barra?: ReactNode;
    inicio?: string;
    className?: string;
    children: ReactNode;
};

export default function Marco({
    lado,
    barra,
    inicio = portada.url(),
    className,
    children,
}: Props) {
    return (
        <div className={cn('marco', className)}>
            <header className="marco-barra">
                <Link
                    href={inicio}
                    className="inline-flex min-h-12 items-center text-[1.375rem] font-bold tracking-[-0.01em]"
                >
                    Vidadent
                </Link>
                {barra}
            </header>
            <main className="contents">
                <div className="marco-lado">{lado}</div>
                <div className="vidrio marco-panel">
                    <Avisos />
                    {children}
                </div>
            </main>
        </div>
    );
}
