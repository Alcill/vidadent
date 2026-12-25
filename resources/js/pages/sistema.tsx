import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Titulo from '@/components/Titulo';
import MarcoPanel from '@/layouts/MarcoPanel';
import { useCuenta } from '@/lib/cuenta';
import { cn } from '@/lib/utils';
import { reenviar } from '@/routes/sistema';

type Aviso = {
    id: number;
    estado: 'pendiente' | 'enviado' | 'fallido';
    cuando: string;
    error: string | null;
    detenido: boolean;
};

type Props = {
    destino: string | null;
    reenvio: Aviso | null;
    lista: Aviso | null;
    espera: number;
};

const detenidos = 'No salió. Revisa que la cola de envío esté prendida.';

function Resultado({
    tono = 'bien',
    children,
}: {
    tono?: 'bien' | 'mal';
    children: string;
}) {
    return (
        <p
            className={cn(
                'text-2xl leading-snug font-medium lg:text-3xl',
                tono === 'mal' && 'text-error',
            )}
        >
            {children}
        </p>
    );
}

function UltimoReenvio({ aviso }: { aviso: Aviso }) {
    if (aviso.estado === 'enviado') {
        return <Resultado>{`Enviada ${aviso.cuando}.`}</Resultado>;
    }

    return (
        <Resultado tono="mal">
            {aviso.estado === 'fallido'
                ? `Falló ${aviso.cuando}. ${aviso.error ?? ''}`
                : 'El último envío no terminó. Inténtalo otra vez.'}
        </Resultado>
    );
}

function textoDeLista(aviso: Aviso | null): string {
    if (!aviso) {
        return 'Todavía no salió ninguna.';
    }

    if (aviso.estado === 'enviado') {
        return `Salió ${aviso.cuando}.`;
    }

    if (aviso.estado === 'fallido') {
        return `Falló ${aviso.cuando}. ${aviso.error ?? ''}`;
    }

    return aviso.detenido ? detenidos : 'Está saliendo.';
}

export default function Sistema({ destino, reenvio, lista, espera }: Props) {
    const { errors } = usePage().props;
    const [enviando, setEnviando] = useState(false);
    const [corte, setCorte] = useState(false);
    const faltan = useCuenta(espera, reenvio?.id);
    const malaLista = lista?.estado === 'fallido' || (lista?.detenido ?? false);

    const enviar = () => {
        setCorte(false);
        router.post(
            reenviar.url(),
            {},
            {
                preserveScroll: true,
                onStart: () => setEnviando(true),
                onNetworkError: () => {
                    setCorte(true);

                    return false;
                },
                onFinish: () => setEnviando(false),
            },
        );
    };

    return (
        <MarcoPanel lado={<Titulo>Sistema</Titulo>}>
            <div className="grid flex-1 content-between gap-10">
                <section className="grid gap-5">
                    {destino ? (
                        <>
                            <Boton
                                type="button"
                                tamano="alto"
                                className="w-full py-4 text-balance"
                                disabled={enviando || faltan > 0}
                                aria-busy={enviando}
                                onClick={enviar}
                            >
                                Reenviar la lista de hoy al odontólogo
                            </Boton>
                            <p className="text-lg text-suave lg:text-xl">
                                Llega a{' '}
                                <span className="break-all text-blanco">
                                    {destino}
                                </span>
                            </p>
                        </>
                    ) : (
                        <Resultado>Falta la cuenta del odontólogo.</Resultado>
                    )}
                    <div className="grid min-h-20 content-start gap-2">
                        <div role="status">
                            {enviando ? (
                                <Resultado>Enviando.</Resultado>
                            ) : corte ? (
                                <Resultado tono="mal">
                                    Se cortó la conexión con el sistema. Recarga
                                    la página para ver si salió.
                                </Resultado>
                            ) : errors.lista ? (
                                <Resultado>{errors.lista}</Resultado>
                            ) : (
                                reenvio && <UltimoReenvio aviso={reenvio} />
                            )}
                        </div>
                        {!enviando && faltan > 0 && (
                            <p className="text-lg text-suave tabular-nums">
                                Puedes repetir en {faltan} s
                            </p>
                        )}
                    </div>
                </section>

                <section>
                    <h2 className="mb-2 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
                        Lista de la mañana
                    </h2>
                    <p
                        className={cn(
                            'text-lg lg:text-xl',
                            malaLista && 'text-error',
                        )}
                    >
                        {textoDeLista(lista)}
                    </p>
                </section>
            </div>
        </MarcoPanel>
    );
}
