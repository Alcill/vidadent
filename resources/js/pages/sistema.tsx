import { Head, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import Escritorio from '@/layouts/Escritorio';
import { useCuenta } from '@/lib/cuenta';
import { reenviar } from '@/routes/sistema';

type Aviso = {
    id: number;
    estado: 'pendiente' | 'enviado' | 'fallido';
    dia: string;
    hora: string;
    error: string | null;
    detenido: boolean;
};

type Props = {
    destino: string | null;
    reenvio: Aviso | null;
    lista: Aviso | null;
    espera: number;
};

type Tono = 'bien' | 'mal' | 'espera';

function Cuadro({
    titulo,
    hora,
    tono,
    estado,
    children,
}: {
    titulo: string;
    hora?: string;
    tono?: Tono;
    estado: string;
    children?: ReactNode;
}) {
    return (
        <section aria-label={titulo} className="vidrio cuadro">
            <h2>{titulo}</h2>
            {hora && <p className="cifra cuadro-hora">{hora}</p>}
            <p className="cuadro-estado" data-tono={tono}>
                {estado}
            </p>
            {children && <p className="mt-2 text-error">{children}</p>}
        </section>
    );
}

function Lista({ aviso }: { aviso: Aviso | null }) {
    const titulo = 'Lista de la mañana';

    if (!aviso) {
        return <Cuadro titulo={titulo} estado="Todavía no salió ninguna" />;
    }

    const { dia, hora, estado, error, detenido } = aviso;

    if (estado === 'enviado') {
        return (
            <Cuadro
                titulo={titulo}
                hora={hora}
                tono="bien"
                estado={`Salió ${dia}`}
            />
        );
    }

    if (estado === 'fallido') {
        return (
            <Cuadro
                titulo={titulo}
                hora={hora}
                tono="mal"
                estado={`Falló ${dia}`}
            >
                {error}
            </Cuadro>
        );
    }

    return detenido ? (
        <Cuadro titulo={titulo} hora={hora} tono="mal" estado="No salió">
            Revisa que la cola de envío esté prendida.
        </Cuadro>
    ) : (
        <Cuadro titulo={titulo} tono="espera" estado="Está saliendo" />
    );
}

function Reenvio({ aviso, corte }: { aviso: Aviso | null; corte: boolean }) {
    const titulo = 'Último reenvío';

    if (corte) {
        return (
            <Cuadro titulo={titulo} tono="mal" estado="Se cortó la conexión">
                Recarga la página para ver si salió.
            </Cuadro>
        );
    }

    if (!aviso) {
        return <Cuadro titulo={titulo} estado="Ninguno todavía" />;
    }

    const { dia, hora, estado, error } = aviso;

    if (estado === 'enviado') {
        return (
            <Cuadro
                titulo={titulo}
                hora={hora}
                tono="bien"
                estado={`Enviada ${dia}`}
            />
        );
    }

    return (
        <Cuadro
            titulo={titulo}
            hora={hora}
            tono="mal"
            estado={estado === 'fallido' ? `Falló ${dia}` : 'No terminó'}
        >
            {estado === 'fallido' ? error : 'Inténtalo otra vez.'}
        </Cuadro>
    );
}

export default function Sistema({ destino, reenvio, lista, espera }: Props) {
    const { errors } = usePage().props;
    const [enviando, setEnviando] = useState(false);
    const [corte, setCorte] = useState(false);
    const faltan = useCuenta(espera, reenvio?.id);
    const quieto = enviando || faltan > 0 || !destino;

    const accion = enviando
        ? 'Enviando'
        : faltan > 0 && reenvio
          ? reenvio.estado === 'enviado'
              ? 'Enviada'
              : 'No salió'
          : 'Reenviar la lista de hoy';
    const detalle = !destino
        ? 'Falta la cuenta del odontólogo.'
        : errors.lista
          ? errors.lista
          : faltan > 0 && !enviando
            ? `Puedes repetir en ${faltan} s`
            : destino;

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
        <Escritorio className="sistema">
            <Head title="Sistema" />
            <h1 className="sr-only">Sistema</h1>
            <button
                type="button"
                className="boton boton-azul sistema-boton"
                disabled={quieto}
                aria-busy={enviando}
                onClick={enviar}
            >
                {accion}
                <span>{detalle}</span>
            </button>
            <p role="status" className="sr-only">
                {enviando || faltan > 0 ? accion : errors.lista}
            </p>
            <div className="sistema-cuadros">
                <Lista aviso={lista} />
                <Reenvio aviso={reenvio} corte={corte} />
            </div>
        </Escritorio>
    );
}
