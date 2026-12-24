import { Head } from '@inertiajs/react';
import type { CSSProperties, Ref } from 'react';

type Props = { children: string; ref?: Ref<HTMLHeadingElement> };

export default function Titulo({ children, ref }: Props) {
    const letras = Math.max(5, ...children.split(' ').map((p) => p.length));

    return (
        <>
            <Head title={children} />
            <h1
                ref={ref}
                tabIndex={-1}
                className="titulo"
                style={{ '--letras': letras } as CSSProperties}
            >
                {children}
            </h1>
        </>
    );
}
