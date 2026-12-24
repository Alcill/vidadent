import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Titulo from '@/components/Titulo';
import MarcoPanel from '@/layouts/MarcoPanel';
import { bloqueos, horarios, logout, miCuenta, servicios } from '@/routes';

const cuenta = { texto: 'Mi cuenta', url: miCuenta.url() };

const secciones = [
    { texto: 'Horarios', url: horarios.url() },
    { texto: 'Bloqueos', url: bloqueos.url() },
    { texto: 'Servicios', url: servicios.url() },
    cuenta,
];

const clases =
    'pildora max-lg:px-3.5 lg:min-h-0 lg:bg-transparent lg:p-0 lg:py-1 lg:text-[min(4rem,4.6vw)] lg:leading-tight lg:font-medium lg:tracking-[-0.045em] lg:text-[#8fb0ba] lg:hover:bg-transparent! lg:hover:text-blanco lg:aria-[current]:bg-transparent lg:aria-[current]:font-medium lg:aria-[current]:text-blanco';

type Props = { titulo: string; children: ReactNode };

export default function MarcoAjustes({ titulo, children }: Props) {
    const { props, url } = usePage();
    const ruta = url.split('?')[0];
    const unica = props.usuario?.rol !== 'odontologo';

    return (
        <MarcoPanel
            className={unica ? undefined : 'marco-ajustes'}
            lado={
                <>
                    {unica ? (
                        <Titulo>{titulo}</Titulo>
                    ) : (
                        <>
                            <Head title={titulo} />
                            <h1 className="sr-only">{titulo}</h1>
                        </>
                    )}
                    <nav aria-label="Ajustes">
                        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:justify-items-start lg:gap-1">
                            {(unica ? [] : secciones).map((opcion) => (
                                <li key={opcion.url} className="grid">
                                    <Link
                                        href={opcion.url}
                                        aria-current={
                                            ruta.startsWith(opcion.url)
                                                ? 'page'
                                                : undefined
                                        }
                                        className={clases}
                                    >
                                        {opcion.texto}
                                    </Link>
                                </li>
                            ))}
                            {ruta === cuenta.url && (
                                <li className="max-lg:col-span-2 max-lg:justify-self-end lg:mt-4">
                                    <Link
                                        href={logout()}
                                        as="button"
                                        className="enlace"
                                    >
                                        Salir
                                    </Link>
                                </li>
                            )}
                        </ul>
                    </nav>
                </>
            }
        >
            {children}
        </MarcoPanel>
    );
}
