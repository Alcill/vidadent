import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import MarcoOdontologo from '@/layouts/MarcoOdontologo';
import { cn } from '@/lib/utils';
import { logout, miCuenta, misCitas, sistema } from '@/routes';
import type { Usuario } from '@/types/global';

const menus: Record<Usuario['rol'], { texto: string; url: string }[]> = {
    paciente: [{ texto: 'Mis citas', url: misCitas.url() }],
    odontologo: [],
    administrador: [{ texto: 'Sistema', url: sistema.url() }],
};

const clases =
    'inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium underline-offset-8 hover:underline min-[26rem]:text-base sm:px-3';

export default function PanelLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<{ soloDobleFactor?: boolean }>();
    const enlaces =
        props.usuario && !props.soloDobleFactor
            ? [
                  ...menus[props.usuario.rol],
                  { texto: 'Mi cuenta', url: miCuenta.url() },
              ]
            : [];

    if (props.usuario?.rol === 'odontologo') {
        return (
            <MarcoOdontologo>
                <div className="max-w-3xl lg:pt-8 [&_h1]:font-titular [&_h1]:text-5xl [&_h1]:tracking-[-0.03em]">
                    {children}
                </div>
            </MarcoOdontologo>
        );
    }

    return (
        <div className="min-h-dvh">
            <header className="sobre-tinta bg-tinta text-blanco">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 px-5 py-3 sm:px-8">
                    <span className="font-marca text-xl font-black uppercase">
                        Vidadent
                    </span>
                    <nav
                        aria-label="Principal"
                        className="-mx-2 flex items-center"
                    >
                        {enlaces.map((enlace) => {
                            const actual = url.startsWith(enlace.url);

                            return (
                                <Link
                                    key={enlace.url}
                                    href={enlace.url}
                                    aria-current={actual ? 'page' : undefined}
                                    className={cn(
                                        clases,
                                        actual && 'underline decoration-2',
                                    )}
                                >
                                    {enlace.texto}
                                </Link>
                            );
                        })}
                        <Link href={logout()} as="button" className={clases}>
                            Salir
                        </Link>
                    </nav>
                </div>
            </header>
            <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
                <Avisos />
                {children}
            </main>
        </div>
    );
}
