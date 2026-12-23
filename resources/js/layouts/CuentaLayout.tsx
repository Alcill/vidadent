import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import { portada } from '@/routes';

export default function CuentaLayout({ children }: { children: ReactNode }) {
    return (
        <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1">
            <header className="sobre-tinta flex flex-col justify-between bg-tinta px-5 py-5 text-blanco sm:px-10 lg:px-12 lg:py-12">
                <Link
                    href={portada()}
                    className="w-fit rounded-sm text-2xl font-semibold tracking-tight lg:text-5xl"
                >
                    Vidadent
                </Link>
                <p className="hidden max-w-xs text-xl lg:block">
                    Tu cuenta del consultorio dental.
                </p>
            </header>
            <main className="w-full max-w-lg px-5 py-10 sm:mx-auto sm:px-10 sm:py-16 lg:mx-0 lg:max-w-xl lg:self-center lg:px-16">
                <Avisos />
                {children}
            </main>
        </div>
    );
}
