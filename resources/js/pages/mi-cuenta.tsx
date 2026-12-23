import { Form, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import Boton, { BotonEnlace } from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Casilla from '@/components/Casilla';
import Titulo from '@/components/Titulo';
import { dobleFactor } from '@/routes';
import { contrasena, enlace, guardar } from '@/routes/mi-cuenta';
import { cancelar } from '@/routes/mi-cuenta/correo';

type Props = {
    cuenta: {
        nombre: string;
        email: string;
        correoPendiente: string | null;
        telefono: string | null;
        aceptaMensajes: boolean;
    };
    tieneClave: boolean;
    dobleFactor: boolean;
    minimoClave: number;
};

function Seccion({
    titulo,
    children,
}: {
    titulo: string;
    children: ReactNode;
}) {
    return (
        <section className="grid gap-5 border-t border-linea py-10 md:grid-cols-[14rem_minmax(0,28rem)] md:gap-10">
            <h2 className="text-xl font-semibold">{titulo}</h2>
            <div>{children}</div>
        </section>
    );
}

export default function MiCuenta({
    cuenta,
    tieneClave,
    dobleFactor: activo,
    minimoClave,
}: Props) {
    const { usuario } = usePage().props;
    const [email, setEmail] = useState(cuenta.email);

    return (
        <>
            <div className="mb-10">
                <Titulo titulo="Mi cuenta" />
            </div>

            <Seccion titulo="Tus datos">
                {cuenta.correoPendiente && (
                    <div className="mb-8 rounded-control border border-borde bg-blanco p-4">
                        <p>
                            Falta confirmar{' '}
                            <strong className="break-words">
                                {cuenta.correoPendiente}
                            </strong>
                            .
                        </p>
                        <p className="mt-1 mb-4 text-sm text-tinta-suave">
                            Abre el enlace que enviamos ahí. Vence en 60
                            minutos. Si ya venció, escribe otra vez el correo
                            nuevo.
                        </p>
                        <Form noValidate {...cancelar.form()}>
                            {({ processing }) => (
                                <Boton
                                    variante="secundario"
                                    procesando={processing}
                                >
                                    Cancelar cambio
                                </Boton>
                            )}
                        </Form>
                    </div>
                )}
                <Form
                    noValidate
                    {...guardar.form()}
                    onSuccess={() => setEmail(cuenta.email)}
                    className="grid gap-5"
                >
                    {({ errors, processing }) => (
                        <>
                            <Campo
                                nombre="nombre"
                                etiqueta="Nombre completo"
                                autoComplete="name"
                                defaultValue={cuenta.nombre}
                                required
                                error={errors.nombre}
                            />
                            <Campo
                                nombre="email"
                                etiqueta="Correo"
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                readOnly={!tieneClave}
                                required
                                ayuda={
                                    tieneClave
                                        ? undefined
                                        : 'Para cambiarlo, primero crea una contraseña.'
                                }
                                error={errors.email}
                            />
                            {email !== cuenta.email && (
                                <CampoClave
                                    nombre="clave_actual"
                                    etiqueta="Contraseña actual"
                                    autoComplete="current-password"
                                    required
                                    ayuda="Te enviaremos un enlace al correo nuevo. Hasta que lo abras, sigue valiendo el actual."
                                    error={errors.clave_actual}
                                />
                            )}
                            {usuario?.rol === 'paciente' && (
                                <>
                                    <Campo
                                        nombre="telefono"
                                        etiqueta="Teléfono"
                                        type="tel"
                                        autoComplete="tel"
                                        defaultValue={cuenta.telefono ?? ''}
                                        required
                                        error={errors.telefono}
                                    />
                                    <Casilla
                                        nombre="acepta_mensajes"
                                        etiqueta="Acepto que el consultorio me escriba sobre mis citas."
                                        defaultChecked={cuenta.aceptaMensajes}
                                    />
                                </>
                            )}
                            <Boton
                                procesando={processing}
                                className="sm:justify-self-start"
                            >
                                Guardar datos
                            </Boton>
                        </>
                    )}
                </Form>
            </Seccion>

            <Seccion titulo="Contraseña">
                {tieneClave ? (
                    <Form
                        noValidate
                        {...contrasena.form()}
                        resetOnSuccess
                        resetOnError
                        className="grid gap-5"
                    >
                        {({ errors, processing }) => (
                            <>
                                <CampoClave
                                    nombre="current_password"
                                    etiqueta="Contraseña actual"
                                    autoComplete="current-password"
                                    required
                                    error={errors.current_password}
                                />
                                <CampoClave
                                    nombre="password"
                                    etiqueta="Contraseña nueva"
                                    autoComplete="new-password"
                                    required
                                    ayuda={`Al menos ${minimoClave} caracteres.`}
                                    error={errors.password}
                                />
                                <CampoClave
                                    nombre="password_confirmation"
                                    etiqueta="Repite la contraseña nueva"
                                    autoComplete="new-password"
                                    required
                                    error={errors.password_confirmation}
                                />
                                <Boton
                                    procesando={processing}
                                    className="sm:justify-self-start"
                                >
                                    Cambiar contraseña
                                </Boton>
                            </>
                        )}
                    </Form>
                ) : (
                    <Form noValidate {...enlace.form()}>
                        {({ processing }) => (
                            <>
                                <p className="mb-5">
                                    Entras con Google y no tienes contraseña. Si
                                    quieres una, te enviamos un enlace a tu
                                    correo y cerramos esta sesión.
                                </p>
                                <Boton
                                    variante="secundario"
                                    procesando={processing}
                                >
                                    Enviar enlace y salir
                                </Boton>
                            </>
                        )}
                    </Form>
                )}
            </Seccion>

            {tieneClave && (
                <Seccion titulo="Verificación en dos pasos">
                    <p className="mb-5">
                        {activo
                            ? 'Está activa. Al ingresar te pedimos un código de tu celular.'
                            : 'Está desactivada. Actívala para pedir también un código de tu celular al ingresar.'}
                    </p>
                    <BotonEnlace href={dobleFactor()} variante="secundario">
                        {activo ? 'Administrar' : 'Activar'}
                    </BotonEnlace>
                </Seccion>
            )}
        </>
    );
}
