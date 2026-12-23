import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type Variante = 'principal' | 'secundario';

const base =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold transition-[background-color,transform] duration-150 ease-salida active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 motion-reduce:transform-none';

const variantes: Record<Variante, string> = {
    principal: 'bg-accion text-blanco hover:bg-accion-fuerte',
    secundario: 'border border-borde bg-blanco text-tinta hover:bg-fondo',
};

export function clasesBoton(
    variante: Variante = 'principal',
    className?: string,
): string {
    return cn(base, variantes[variante], className);
}

type Props = ComponentProps<'button'> & {
    variante?: Variante;
    procesando?: boolean;
};

export default function Boton({
    variante,
    procesando = false,
    className,
    children,
    ...props
}: Props) {
    return (
        <button
            type="submit"
            disabled={procesando}
            aria-busy={procesando}
            className={clasesBoton(variante, className)}
            {...props}
        >
            {procesando ? 'Un momento' : children}
        </button>
    );
}

export function BotonEnlace({
    variante,
    className,
    ...props
}: ComponentProps<typeof Link> & { variante?: Variante }) {
    return <Link className={clasesBoton(variante, className)} {...props} />;
}
