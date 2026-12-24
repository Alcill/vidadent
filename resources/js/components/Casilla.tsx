import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'input'>, 'name' | 'id' | 'type'> & {
    nombre: string;
    etiqueta: string;
};

export default function Casilla({ nombre, etiqueta, ...props }: Props) {
    return (
        <label
            htmlFor={nombre}
            className="flex min-h-12 cursor-pointer items-center gap-3.5"
        >
            <input
                id={nombre}
                name={nombre}
                type="checkbox"
                value="1"
                className="size-6 shrink-0"
                {...props}
            />
            <span>{etiqueta}</span>
        </label>
    );
}
