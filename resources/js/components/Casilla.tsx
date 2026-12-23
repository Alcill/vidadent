import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'input'>, 'name' | 'id' | 'type'> & {
    nombre: string;
    etiqueta: string;
};

export default function Casilla({ nombre, etiqueta, ...props }: Props) {
    return (
        <label
            htmlFor={nombre}
            className="flex min-h-11 cursor-pointer items-start gap-3 py-2"
        >
            <input
                id={nombre}
                name={nombre}
                type="checkbox"
                value="1"
                className="mt-0.5 size-5 shrink-0"
                {...props}
            />
            <span>{etiqueta}</span>
        </label>
    );
}
