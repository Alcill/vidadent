import { Form, Head, Link, usePage } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Escritorio from '@/layouts/Escritorio';
import { logout } from '@/routes';
import {
    confirm,
    disable,
    enable,
    regenerateRecoveryCodes,
} from '@/routes/two-factor';

type Props = {
    activo: boolean;
    obligatorio: boolean;
    configuracion: { qr: string; clave: string } | null;
    codigos: string[];
};

function Codigos({ codigos }: { codigos: string[] }) {
    return (
        <section className="mb-8">
            <h2 className="text-[1.75rem] font-semibold tracking-[-0.02em]">
                Códigos de respaldo
            </h2>
            <p className="mt-2 text-lg">
                Guárdalos ahora, no se muestran otra vez. Cada uno sirve una
                vez, si pierdes el celular.
            </p>
            <ul className="mt-5 grid gap-x-10 gap-y-2 rounded-fila bg-[rgb(0_0_0/0.3)] p-5 font-mono text-lg sm:grid-cols-2">
                {codigos.map((codigo) => (
                    <li key={codigo} className="break-all">
                        {codigo}
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Configurar({ qr, clave }: { qr: string; clave: string }) {
    return (
        <div className="grid flex-1 content-center gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-10">
            <div className="md:w-72">
                <img
                    src={qr}
                    alt="Código QR"
                    className="w-full max-w-72 rounded-fila bg-blanco p-5"
                />
                <p className="mt-4 font-mono break-all">{clave}</p>
            </div>
            <div>
                <p className="mb-6 text-xl">
                    Escanea el código con Google Authenticator u otra aplicación
                    igual.
                </p>
                <Form
                    noValidate
                    {...confirm.form()}
                    errorBag="confirmTwoFactorAuthentication"
                    resetOnError
                    className="formulario"
                >
                    {({ errors, processing }) => (
                        <>
                            <Campo
                                nombre="code"
                                etiqueta="Código de 6 dígitos"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                required
                                className="tracking-[0.3em] tabular-nums"
                                error={errors.code}
                            />
                            <Boton tamano="medio" procesando={processing}>
                                Confirmar
                            </Boton>
                        </>
                    )}
                </Form>
            </div>
        </div>
    );
}

export default function DobleFactor({
    activo,
    obligatorio,
    configuracion,
    codigos,
}: Props) {
    const { soloDobleFactor } = usePage<{ soloDobleFactor?: boolean }>().props;

    return (
        <Escritorio className="ajustes">
            <Head title="Verificación en dos pasos" />
            <div className="flex flex-col gap-4">
                <h1 className="ajustes-titulo">Verificación en dos pasos</h1>
                {obligatorio && !activo && (
                    <p className="text-xl">
                        Tu cuenta la necesita para continuar.
                    </p>
                )}
                {soloDobleFactor && (
                    <Link
                        href={logout()}
                        as="button"
                        className="enlace self-start lg:mt-auto"
                    >
                        Salir
                    </Link>
                )}
            </div>
            <div className="vidrio ajustes-panel py-4">
                {activo && (
                    <div className="grid flex-1 content-center">
                        {codigos.length > 0 && <Codigos codigos={codigos} />}
                        <div className="grid gap-3.5">
                            <Form
                                noValidate
                                {...regenerateRecoveryCodes.form()}
                                className="grid"
                            >
                                {({ processing }) => (
                                    <Boton
                                        variante="velo"
                                        tamano="medio"
                                        procesando={processing}
                                    >
                                        Crear códigos de respaldo
                                    </Boton>
                                )}
                            </Form>
                            <Form
                                noValidate
                                {...disable.form()}
                                className="grid"
                            >
                                {({ processing }) => (
                                    <Boton
                                        variante="velo"
                                        tamano="medio"
                                        procesando={processing}
                                    >
                                        Desactivar
                                    </Boton>
                                )}
                            </Form>
                        </div>
                    </div>
                )}

                {!activo && configuracion && <Configurar {...configuracion} />}

                {!activo && !configuracion && (
                    <Form
                        noValidate
                        {...enable.form()}
                        className="grid flex-1 content-center gap-8"
                    >
                        {({ processing }) => (
                            <>
                                <p className="text-2xl leading-snug lg:text-4xl">
                                    Al ingresar te pediremos también un código
                                    de tu celular.
                                </p>
                                <Boton tamano="alto" procesando={processing}>
                                    Activar
                                </Boton>
                            </>
                        )}
                    </Form>
                )}
            </div>
        </Escritorio>
    );
}
