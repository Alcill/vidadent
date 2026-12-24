import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type Estilo = {
    variante?: 'azul' | 'blanco' | 'velo';
    tamano?: 'alto' | 'medio';
};

export function clasesBoton(
    { variante = 'azul', tamano }: Estilo = {},
    className?: string,
): string {
    return cn(
        'boton',
        `boton-${variante}`,
        tamano && `boton-${tamano}`,
        className,
    );
}

type Props = ComponentProps<'button'> & Estilo & { procesando?: boolean };

export default function Boton({
    variante,
    tamano,
    procesando = false,
    className,
    ...props
}: Props) {
    return (
        <button
            type="submit"
            disabled={procesando}
            aria-busy={procesando}
            className={clasesBoton({ variante, tamano }, className)}
            {...props}
        />
    );
}

export function BotonEnlace({
    variante,
    tamano,
    className,
    ...props
}: ComponentProps<typeof Link> & Estilo) {
    return (
        <Link
            className={clasesBoton({ variante, tamano }, className)}
            {...props}
        />
    );
}

export function BotonWhatsapp({
    variante,
    tamano,
    className,
    children = 'WhatsApp',
    ...props
}: ComponentProps<'a'> & Estilo) {
    return (
        <a
            target="_blank"
            rel="noreferrer"
            className={clasesBoton({ variante, tamano }, className)}
            {...props}
        >
            {children}
        </a>
    );
}
