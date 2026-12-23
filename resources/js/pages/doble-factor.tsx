import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Titulo from '@/components/Titulo';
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
        <section className="mt-8">
            <h2 className="text-xl font-semibold">Códigos de respaldo</h2>
            <p className="mt-2 max-w-prose">
                Guárdalos en un lugar seguro. Cada uno sirve una vez, si pierdes
                el celular. No los volveremos a mostrar.
            </p>
            <ul className="mt-5 grid w-fit gap-x-10 gap-y-2 rounded-control bg-blanco p-5 font-mono sm:grid-cols-2">
                {codigos.map((codigo) => (
                    <li key={codigo}>{codigo}</li>
                ))}
            </ul>
        </section>
    );
}

function Configurar({ qr, clave }: { qr: string; clave: string }) {
    return (
        <div className="mt-8 grid gap-8 md:grid-cols-[auto_minmax(0,24rem)] md:justify-start md:gap-12">
            <img
                src={qr}
                alt="Código QR para tu aplicación de autenticación"
                className="size-56 rounded-control bg-blanco p-4"
            />
            <div>
                <p>
                    Escanea el código con tu aplicación de autenticación, como
                    Google Authenticator. Si no puedes, escribe esta clave.
                </p>
                <p className="mt-3 font-mono break-all">{clave}</p>
                <Form
                    noValidate
                    {...confirm.form()}
                    errorBag="confirmTwoFactorAuthentication"
                    resetOnError
                    className="mt-6 grid gap-5"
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
                            <Boton procesando={processing}>
                                Confirmar código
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
    return (
        <>
            <Titulo titulo="Verificación en dos pasos">
                {obligatorio && !activo
                    ? 'La cuenta de administrador la necesita. Actívala para continuar.'
                    : 'Además de tu contraseña, pide un código de tu celular al ingresar.'}
            </Titulo>

            {activo && (
                <>
                    {codigos.length > 0 && <Codigos codigos={codigos} />}
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Form noValidate {...regenerateRecoveryCodes.form()}>
                            {({ processing }) => (
                                <Boton
                                    variante="secundario"
                                    procesando={processing}
                                >
                                    Crear códigos de respaldo nuevos
                                </Boton>
                            )}
                        </Form>
                        <Form noValidate {...disable.form()}>
                            {({ processing }) => (
                                <Boton
                                    variante="secundario"
                                    procesando={processing}
                                >
                                    Desactivar
                                </Boton>
                            )}
                        </Form>
                    </div>
                </>
            )}

            {!activo && configuracion && <Configurar {...configuracion} />}

            {!activo && !configuracion && (
                <Form noValidate {...enable.form()} className="mt-8">
                    {({ processing }) => (
                        <Boton procesando={processing}>Activar</Boton>
                    )}
                </Form>
            )}
        </>
    );
}
