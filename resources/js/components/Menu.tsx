import { Link, usePage } from '@inertiajs/react';
import { BotonEnlace } from '@/components/Boton';
import { cn } from '@/lib/utils';
import {
    agenda,
    bloqueos,
    dobleFactor,
    horarios,
    miCuenta,
    misCitas,
    reservar,
    servicios,
    sistema,
} from '@/routes';
import { agendar, semana } from '@/routes/agenda';
import type { Usuario } from '@/types/global';

type Opcion = { texto: string; url: string; propias?: string[] };

const cuenta = {
    texto: 'Mi cuenta',
    url: miCuenta.url(),
    propias: [dobleFactor.url()],
};

const menus: Record<Usuario['rol'], Opcion[]> = {
    paciente: [{ texto: 'Mis citas', url: misCitas.url() }, cuenta],
    odontologo: [
        { texto: 'Hoy', url: agenda.url() },
        { texto: 'Semana', url: semana.url() },
        {
            texto: 'Ajustes',
            url: horarios.url(),
            propias: [
                bloqueos.url(),
                servicios.url(),
                miCuenta.url(),
                dobleFactor.url(),
            ],
        },
    ],
    administrador: [{ texto: 'Sistema', url: sistema.url() }, cuenta],
};

const acciones: Partial<Record<Usuario['rol'], string>> = {
    paciente: reservar.url(),
    odontologo: agendar.url(),
};

const opcionDelMenu =
    'flex min-h-14 items-center justify-center rounded-full px-1.5 text-[1.0625rem] font-medium whitespace-nowrap text-suave transition-colors duration-150 hover:text-blanco aria-[current]:bg-[rgb(255_255_255/0.18)] aria-[current]:font-semibold aria-[current]:text-blanco lg:min-h-12 lg:px-6.5 lg:text-lg';

/**
 * La acción puede ir en otra parte.
 */
export default function Menu({ accionEnPanel = false }) {
    const { props, url } = usePage<{ soloDobleFactor?: boolean }>();
    const ruta = url.split('?')[0];
    const rol = props.soloDobleFactor ? undefined : props.usuario?.rol;

    if (!rol) {
        return null;
    }

    const accion = acciones[rol];

    return (
        <nav aria-label="Principal" className="menu">
            <ul className="flex flex-1 rounded-full lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:bg-velo-leve lg:p-1.5 lg:shadow-[inset_0_1px_0_rgb(255_255_255/0.3),inset_0_0_0_1px_rgb(255_255_255/0.07)]">
                {menus[rol].map((opcion) => (
                    <li key={opcion.url} className="flex-1">
                        <Link
                            href={opcion.url}
                            aria-current={
                                ruta === opcion.url ||
                                opcion.propias?.includes(ruta)
                                    ? 'page'
                                    : undefined
                            }
                            className={opcionDelMenu}
                        >
                            {opcion.texto}
                        </Link>
                    </li>
                ))}
            </ul>
            {accion && ruta !== accion && (
                <BotonEnlace
                    href={accion}
                    className={cn(
                        'px-3.5 text-[1.0625rem] whitespace-nowrap lg:px-7.5 lg:text-xl',
                        accionEnPanel && 'lg:hidden',
                    )}
                >
                    Agendar cita
                </BotonEnlace>
            )}
        </nav>
    );
}
