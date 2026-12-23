import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const clasesEntrada =
    'min-h-12 w-full rounded-control border border-borde bg-blanco px-3.5 text-base text-tinta aria-invalid:border-error';

type Props = Omit<ComponentProps<'input'>, 'name' | 'id'> & {
    nombre: string;
    etiqueta: string;
    ayuda?: string;
    error?: string;
};

export function describir(
    nombre: string,
    ayuda?: string,
    error?: string,
): string | undefined {
    return (
        cn(ayuda && `${nombre}-ayuda`, error && `${nombre}-error`) || undefined
    );
}

export function Notas({
    nombre,
    ayuda,
    error,
}: Pick<Props, 'nombre' | 'ayuda' | 'error'>) {
    return (
        <>
            {ayuda && (
                <p
                    id={`${nombre}-ayuda`}
                    className="mt-1.5 text-sm text-tinta-suave"
                >
                    {ayuda}
                </p>
            )}
            {error && (
                <p
                    id={`${nombre}-error`}
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-error"
                >
                    {error}
                </p>
            )}
        </>
    );
}

export default function Campo({
    nombre,
    etiqueta,
    ayuda,
    error,
    className,
    ...props
}: Props) {
    return (
        <div>
            <label htmlFor={nombre} className="mb-1.5 block font-medium">
                {etiqueta}
            </label>
            <input
                id={nombre}
                name={nombre}
                aria-invalid={error ? true : undefined}
                aria-describedby={describir(nombre, ayuda, error)}
                className={cn(
                    clasesEntrada,
                    'read-only:bg-fondo read-only:text-tinta-suave',
                    className,
                )}
                {...props}
            />
            <Notas nombre={nombre} ayuda={ayuda} error={error} />
        </div>
    );
}
