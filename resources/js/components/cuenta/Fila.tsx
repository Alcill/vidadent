import { Form } from '@inertiajs/react';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import Boton from '@/components/Boton';

type Contenido =
    | ReactNode
    | ((estado: { errors: Record<string, string> }) => ReactNode);

type Props = {
    etiqueta: string;
    valor: ReactNode;
    nota?: ReactNode;
    accion?: ReactNode;
};

export function Fila({ etiqueta, valor, nota, accion }: Props) {
    return (
        <li className="renglon-cuenta">
            <h2>{etiqueta}</h2>
            <div className="min-w-0">
                <p className="renglon-valor">{valor}</p>
                {nota}
            </div>
            {accion}
        </li>
    );
}

export function FilaQueCambia({
    abierta,
    boton = 'Cambiar',
    guardar = 'Guardar',
    formulario,
    onAbrir,
    onCerrar,
    children,
    ...fila
}: Omit<Props, 'accion'> & {
    abierta: boolean;
    boton?: string;
    guardar?: string;
    formulario: Omit<ComponentProps<typeof Form>, 'children'>;
    onAbrir: () => void;
    onCerrar: () => void;
    children: Contenido;
}) {
    const cambiar = useRef<HTMLButtonElement>(null);
    const estaba = useRef(abierta);

    useEffect(() => {
        if (estaba.current && !abierta) {
            cambiar.current?.focus({ preventScroll: true });
        }

        estaba.current = abierta;
    }, [abierta]);

    if (!abierta) {
        return (
            <Fila
                {...fila}
                accion={
                    <Boton
                        ref={cambiar}
                        type="button"
                        variante="velo"
                        className="boton-corto"
                        aria-label={`${boton}, ${fila.etiqueta.toLowerCase()}`}
                        onClick={onAbrir}
                    >
                        {boton}
                    </Boton>
                }
            />
        );
    }

    return (
        <li className="renglon-cuenta" data-abierta>
            <h2>{fila.etiqueta}</h2>
            <Form
                noValidate
                {...formulario}
                options={{ preserveScroll: true, preserveState: true }}
                onSuccess={onCerrar}
            >
                {(estado) => (
                    <>
                        {typeof children === 'function'
                            ? children(estado)
                            : children}
                        <div className="renglon-botones">
                            <Boton procesando={estado.processing}>
                                {guardar}
                            </Boton>
                            <Boton
                                type="button"
                                variante="velo"
                                onClick={onCerrar}
                            >
                                Cancelar
                            </Boton>
                        </div>
                    </>
                )}
            </Form>
        </li>
    );
}

/**
 * El correo nuevo espera su enlace.
 */
export function Pendiente({
    correo,
    formulario,
}: {
    correo: string;
    formulario: Omit<ComponentProps<typeof Form>, 'children'>;
}) {
    return (
        <Form noValidate {...formulario} className="renglon-pendiente">
            {({ processing }) => (
                <>
                    <p>
                        Falta confirmar{' '}
                        <strong className="wrap-anywhere">{correo}</strong>.
                        Abre el enlace que te enviamos, vence en 60 minutos.
                    </p>
                    <button
                        type="submit"
                        className="enlace shrink-0"
                        disabled={processing}
                    >
                        Cancelar cambio
                    </button>
                </>
            )}
        </Form>
    );
}
