import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avisos from '@/components/Avisos';
import { cn } from '@/lib/utils';
import { agenda, horarios, logout, miCuenta, servicios } from '@/routes';

const enlaces = [
    { texto: 'Agenda', url: agenda.url() },
    { texto: 'Horarios', url: horarios.url() },
    { texto: 'Servicios', url: servicios.url() },
    { texto: 'Mi cuenta', url: miCuenta.url() },
];

type Props = {
    columna?: ReactNode;
    angosta?: boolean;
    onAnotar?: () => void;
    children: ReactNode;
};

export default function MarcoOdontologo({
    columna,
    angosta = false,
    onAnotar,
    children,
}: Props) {
    const { url } = usePage();
    const actual = (enlace: string) =>
        url.startsWith(enlace) ? 'page' : undefined;

    return (
        <div
            className={cn(
                'min-h-dvh lg:grid',
                angosta
                    ? 'lg:grid-cols-[17rem_minmax(0,1fr)]'
                    : 'lg:grid-cols-[minmax(20rem,30vw)_minmax(0,1fr)] 2xl:grid-cols-[34rem_minmax(0,1fr)]',
            )}
        >
            <header
                className={cn(
                    'sobre-tinta flex flex-col bg-tinta px-5 pt-[env(safe-area-inset-top)] text-blanco sm:px-8 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto',
                    angosta ? 'lg:px-7' : 'xl:px-12',
                )}
            >
                <div className="flex min-h-14 items-center justify-between lg:min-h-0 lg:pt-8">
                    <span className="font-marca text-xl font-black uppercase lg:text-2xl">
                        Vidadent
                    </span>
                    <Link
                        href={logout()}
                        as="button"
                        className="-mr-2 inline-flex min-h-11 items-center rounded-sm px-2 text-niebla underline-offset-4 hover:underline lg:hidden"
                    >
                        Salir
                    </Link>
                </div>
                {columna && <div className="pt-2 pb-6 lg:py-10">{columna}</div>}
                <nav
                    aria-label="Principal"
                    className="mt-auto hidden pb-6 text-lg lg:block"
                >
                    <ul className="border-t border-tinta-media pt-4">
                        {enlaces.map((enlace) => (
                            <li key={enlace.url}>
                                <Link
                                    href={enlace.url}
                                    aria-current={actual(enlace.url)}
                                    className="flex min-h-11 items-center rounded-sm text-niebla underline-offset-8 hover:text-blanco aria-[current]:font-semibold aria-[current]:text-blanco aria-[current]:underline aria-[current]:decoration-2"
                                >
                                    {enlace.texto}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link
                                href={logout()}
                                as="button"
                                className="flex min-h-11 items-center rounded-sm text-niebla hover:text-blanco"
                            >
                                Salir
                            </Link>
                        </li>
                    </ul>
                </nav>
            </header>
            <main className="min-w-0 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-8 lg:pt-0 lg:pb-16 xl:px-12">
                <div className="lg:pt-8 [&:not(:has(>*))]:hidden">
                    <Avisos />
                </div>
                {children}
            </main>
            <nav
                aria-label="Principal"
                className="sobre-tinta fixed inset-x-0 bottom-0 z-20 flex bg-tinta px-1 pb-[env(safe-area-inset-bottom)] text-blanco *:grow *:basis-14 max-[24.25rem]:*:text-sm lg:hidden"
            >
                {onAnotar && (
                    <button
                        type="button"
                        id="anotar-movil"
                        aria-label="Anotar cita"
                        onClick={onAnotar}
                        className="order-1 mx-0.5 my-2 inline-flex min-h-12 items-center justify-center rounded-control bg-accion px-1.5 text-[0.9375rem] font-semibold transition-[background-color,transform] duration-150 ease-salida active:scale-[0.97] active:bg-accion-fuerte motion-reduce:transform-none"
                    >
                        Anotar
                    </button>
                )}
                {enlaces.map((enlace, i) => (
                    <Link
                        key={enlace.url}
                        href={enlace.url}
                        aria-current={actual(enlace.url)}
                        className={cn(
                            i > 1 && 'order-2',
                            'flex min-h-16 items-center justify-center rounded-sm text-center text-[0.9375rem] whitespace-nowrap text-niebla underline-offset-8 active:bg-tinta-media aria-[current]:font-semibold aria-[current]:text-blanco aria-[current]:underline aria-[current]:decoration-2',
                        )}
                    >
                        {enlace.texto}
                    </Link>
                ))}
            </nav>
        </div>
    );
}
