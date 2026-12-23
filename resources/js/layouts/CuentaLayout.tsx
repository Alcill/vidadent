import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import Muela from '@/components/Muela';
import { portada } from '@/routes';

export default function CuentaLayout({ children }: { children: ReactNode }) {
    return (
        <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1">
            <header className="sobre-tinta relative h-28 overflow-clip bg-tinta text-blanco lg:sticky lg:top-0 lg:h-dvh">
                <Link
                    href={portada()}
                    aria-label="Vidadent, ir a la portada"
                    className="palabra absolute top-10 left-5 rounded-sm text-[clamp(2.5rem,13vw,4.5rem)] sm:left-10 lg:inset-x-0 lg:top-[26dvh] lg:text-center lg:text-[8.55vw]"
                >
                    Vidadent
                </Link>
                <Muela className="pointer-events-none absolute top-3 right-3 h-40 w-auto sm:right-10 lg:top-[calc(26dvh+3vw)] lg:right-auto lg:left-1/2 lg:h-[min(58dvh,44vw)] lg:-translate-x-1/2" />
            </header>
            <main className="w-full max-w-lg px-5 py-10 sm:mx-auto sm:px-10 sm:py-16 lg:mx-0 lg:max-w-xl lg:self-center lg:px-16">
                <Avisos />
                {children}
            </main>
        </div>
    );
}
