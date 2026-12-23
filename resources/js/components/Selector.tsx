import type { ComponentProps } from 'react';
import { clasesEntrada, describir, Notas } from '@/components/Campo';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentProps<'select'>, 'name' | 'id'> & {
    nombre: string;
    etiqueta: string;
    etiquetaOculta?: boolean;
    ayuda?: string;
    error?: string;
};

export default function Selector({
    nombre,
    etiqueta,
    etiquetaOculta = false,
    ayuda,
    error,
    className,
    ...props
}: Props) {
    return (
        <div>
            <label
                htmlFor={nombre}
                className={
                    etiquetaOculta ? 'sr-only' : 'mb-1.5 block font-medium'
                }
            >
                {etiqueta}
            </label>
            <select
                id={nombre}
                name={nombre}
                aria-invalid={error ? true : undefined}
                aria-describedby={describir(nombre, ayuda, error)}
                className={cn(clasesEntrada, 'tabular-nums', className)}
                {...props}
            />
            <Notas nombre={nombre} ayuda={ayuda} error={error} />
        </div>
    );
}
