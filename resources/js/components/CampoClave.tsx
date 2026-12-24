import { Eye, EyeOff } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { clasesEtiqueta, describir, Notas } from '@/components/Campo';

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
            <label htmlFor={nombre} className={clasesEtiqueta}>
                {etiqueta}
            </label>
            <div className="relative">
                <input
                    id={nombre}
                    name={nombre}
                    type={visible ? 'text' : 'password'}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describir(nombre, ayuda, error)}
                    className="campo pr-16"
                    {...props}
                />
                <button
                    type="button"
                    aria-label={
                        visible ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    onClick={() => setVisible(!visible)}
                    className="absolute inset-y-0 right-0 grid w-14 place-items-center rounded-2xl text-suave hover:text-blanco"
                >
                    <Icono className="size-6" aria-hidden />
                </button>
            </div>
            <Notas nombre={nombre} ayuda={ayuda} error={error} />
        </div>
    );
}
