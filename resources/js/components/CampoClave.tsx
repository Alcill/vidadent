import { Eye, EyeOff } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { clasesEntrada, describir, Notas } from '@/components/Campo';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentProps<'input'>, 'name' | 'id' | 'type'> & {
    nombre: string;
    etiqueta: string;
    ayuda?: string;
    error?: string;
};

export default function CampoClave({
    nombre,
    etiqueta,
    ayuda,
    error,
    ...props
}: Props) {
    const [visible, setVisible] = useState(false);
    const Icono = visible ? EyeOff : Eye;

    return (
        <div>
            <label htmlFor={nombre} className="mb-1.5 block font-medium">
                {etiqueta}
            </label>
            <div className="relative">
                <input
                    id={nombre}
                    name={nombre}
                    type={visible ? 'text' : 'password'}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describir(nombre, ayuda, error)}
                    className={cn(clasesEntrada, 'pr-13')}
                    {...props}
                />
                <button
                    type="button"
                    aria-label={
                        visible ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    onClick={() => setVisible(!visible)}
                    className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-control text-tinta-suave hover:text-tinta"
                >
                    <Icono className="size-5" aria-hidden />
                </button>
            </div>
            <Notas nombre={nombre} ayuda={ayuda} error={error} />
        </div>
    );
}
