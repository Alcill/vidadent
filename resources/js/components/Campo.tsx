import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const clasesEtiqueta =
    'mb-2 block text-lg font-medium lg:text-xl [.alto_&]:lg:text-[1.75rem]';

type Props = Omit<ComponentProps<'input'>, 'name' | 'id'> & {
    nombre: string;
    etiqueta?: string;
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
                <p id={`${nombre}-ayuda`} className="mt-2 text-suave">
                    {ayuda}
                </p>
            )}
            {error && (
                <p
                    id={`${nombre}-error`}
                    role="alert"
                    className="mt-2 text-lg font-medium text-error"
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
            {etiqueta && (
                <label htmlFor={nombre} className={clasesEtiqueta}>
                    {etiqueta}
                </label>
            )}
            <input
                id={nombre}
                name={nombre}
                aria-invalid={error ? true : undefined}
                aria-describedby={describir(nombre, ayuda, error)}
                className={cn('campo', className)}
                {...props}
            />
            <Notas nombre={nombre} ayuda={ayuda} error={error} />
        </div>
    );
}
