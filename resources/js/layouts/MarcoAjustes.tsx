import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Escritorio from '@/layouts/Escritorio';
import { cn } from '@/lib/utils';
import { bloqueos, horarios, miCuenta, servicios } from '@/routes';

const secciones = [
    { texto: 'Horarios', url: horarios.url() },
    { texto: 'Bloqueos', url: bloqueos.url() },
    { texto: 'Servicios', url: servicios.url() },
    { texto: 'Mi cuenta', url: miCuenta.url() },
];

type Props = { titulo: string; className?: string; children: ReactNode };

export default function MarcoAjustes({ titulo, className, children }: Props) {
    const { props, url } = usePage();
    const conSecciones = props.usuario?.rol === 'odontologo';

    return (
        <Escritorio className="ajustes">
            <Head title={titulo} />
            {conSecciones ? (
                <nav aria-label="Ajustes">
                    <h1 className="sr-only">{titulo}</h1>
                    <ul className="ajustes-lado">
                        {secciones.map((opcion) => (
                            <li key={opcion.url}>
                                <Link
                                    href={opcion.url}
                                    aria-current={
                                        url.split('?')[0] === opcion.url
                                            ? 'page'
                                            : undefined
                                    }
                                >
                                    {opcion.texto}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            ) : (
                <h1 className="ajustes-titulo">{titulo}</h1>
            )}
            <div className={cn('vidrio ajustes-panel', className)}>
                {children}
            </div>
        </Escritorio>
    );
}
