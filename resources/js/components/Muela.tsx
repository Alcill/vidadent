import type { ComponentProps } from 'react';
import muelaMovil from '@/../images/muela-movil.webp';
import muela from '@/../images/muela.webp';

export default function Muela({
    alt = '',
    ...props
}: Omit<ComponentProps<'img'>, 'src' | 'srcSet'>) {
    return (
        <picture>
            <source media="(max-width: 47.99rem)" srcSet={muelaMovil} />
            <img
                src={muela}
                alt={alt}
                width={990}
                height={1440}
                draggable={false}
                {...props}
            />
        </picture>
    );
}
