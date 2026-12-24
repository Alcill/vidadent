import { Head } from '@inertiajs/react';
import type { ReactNode, Ref } from 'react';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';

type Props = {
    dia: string;
    ref?: Ref<HTMLHeadingElement>;
    paraLector?: string;
    children?: ReactNode;
};

export default function FechaGrande({ dia, ref, paraLector, children }: Props) {
    const { semana, numero, mes } = partesDelDia(dia);

    return (
        <>
            <Head title={mayuscula(diaLargo(dia))} />
            <h1 ref={ref} tabIndex={-1} className="outline-none">
                <span className="sr-only">
                    {mayuscula(diaLargo(dia))}
                    {paraLector && `, ${paraLector}`}
                </span>
                <span aria-hidden className="fecha">
                    <span className="semana">{mayuscula(semana)}</span>
                    <span className="cifra numero">{numero}</span>
                    <span className="mes">{mes}</span>
                </span>
            </h1>
            {children && (
                <p className="text-[1.375rem] break-words text-suave lg:mt-auto lg:pt-6 lg:text-4xl">
                    {children}
                </p>
            )}
        </>
    );
}
