import { Form, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import AvisosDeCitas from '@/components/AvisosDeCitas';
import type { Avisos } from '@/components/AvisosDeCitas';
import Boton, { BotonEnlace } from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Casilla from '@/components/Casilla';
import MarcoAjustes from '@/layouts/MarcoAjustes';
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
    avisos: Avisos | null;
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
        <section>
            <h2 className="mb-5 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
                {titulo}
            </h2>
            {children}
        </section>
    );
}

export default function MiCuenta({
    cuenta,
    avisos,
    tieneClave,
    dobleFactor: activo,
    minimoClave,
}: Props) {
    const { usuario } = usePage().props;
    const [email, setEmail] = useState(cuenta.email);

    return (
        <MarcoAjustes titulo="Mi cuenta">
            <div className="grid gap-12 xl:grid-cols-2 xl:gap-10">
                <div className="grid min-w-0 content-start gap-10">
                    <Seccion titulo="Datos">
                        {cuenta.correoPendiente && (
                            <div className="mb-6 rounded-fila bg-velo p-5">
                                <p>
                                    Falta confirmar{' '}
                                    <strong className="break-words">
                                        {cuenta.correoPendiente}
                                    </strong>
                                    .
                                </p>
                                <p className="mt-1 mb-4">
                                    Abre el enlace que te enviamos. Vence en 60
                                    minutos.
                                </p>
                                <Form noValidate {...cancelar.form()}>
                                    {({ processing }) => (
                                        <Boton
                                            variante="velo"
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
                                        etiqueta="Nombre"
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
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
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
                                            ayuda="El correo cambia cuando abras el enlace que te enviaremos."
                                            error={errors.clave_actual}
                                        />
                                    )}
                                    {usuario?.rol === 'paciente' && (
                                        <>
                                            <Campo
                                                nombre="telefono"
                                                etiqueta="Celular"
                                                type="tel"
                                                autoComplete="tel"
                                                defaultValue={
                                                    cuenta.telefono ?? ''
                                                }
                                                required
                                                error={errors.telefono}
                                            />
                                            <Casilla
                                                nombre="acepta_mensajes"
                                                etiqueta="Acepto que el consultorio me escriba sobre mis citas."
                                                defaultChecked={
                                                    cuenta.aceptaMensajes
                                                }
                                            />
                                        </>
                                    )}
                                    <Boton procesando={processing}>
                                        Guardar
                                    </Boton>
                                </>
                            )}
                        </Form>
                    </Seccion>

                    {avisos && (
                        <Seccion titulo="Avisos de citas">
                            <AvisosDeCitas avisos={avisos} />
                        </Seccion>
                    )}
                </div>

                <div className="grid min-w-0 content-start gap-10">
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
                                        <Boton procesando={processing}>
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
                                            Te enviamos un enlace para crearla y
                                            se cierra esta sesión.
                                        </p>
                                        <Boton
                                            variante="velo"
                                            procesando={processing}
                                        >
                                            Enviar enlace
                                        </Boton>
                                    </>
                                )}
                            </Form>
                        )}
                    </Seccion>

                    {tieneClave && (
                        <Seccion titulo="Verificación en dos pasos">
                            <BotonEnlace
                                href={dobleFactor()}
                                variante="velo"
                                className="w-full"
                            >
                                {activo ? 'Activa, cambiar' : 'Activar'}
                            </BotonEnlace>
                        </Seccion>
                    )}
                </div>
            </div>
        </MarcoAjustes>
    );
}
