import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import { clasesEnlace } from '@/components/Enlace';
import Titulo from '@/components/Titulo';
import { logout } from '@/routes';
import { corregir } from '@/routes/correo';
import { send } from '@/routes/verification';

export default function VerificarCorreo({ email }: { email: string }) {
    const [corrigiendo, setCorrigiendo] = useState(false);

    return (
        <>
            <Titulo titulo="Revisa tu correo">
                Enviamos un enlace a{' '}
                <strong className="break-words text-tinta">{email}</strong>.
                Ábrelo para activar tu cuenta.
            </Titulo>
            <Form noValidate {...send.form()} className="mt-8">
                {({ processing }) => (
                    <Boton
                        variante="secundario"
                        procesando={processing}
                        className="w-full sm:w-auto"
                    >
                        Enviar otro enlace
                    </Boton>
                )}
            </Form>
            {corrigiendo ? (
                <Form
                    noValidate
                    {...corregir.form()}
                    resetOnError={['clave_actual']}
                    onSuccess={() => setCorrigiendo(false)}
                    className="mt-10 grid gap-5 border-t border-linea pt-8"
                >
                    {({ errors, processing }) => (
                        <>
                            <h2 className="text-xl font-semibold">
                                Corrige tu correo
                            </h2>
                            <Campo
                                nombre="email"
                                etiqueta="Correo"
                                type="email"
                                autoComplete="email"
                                defaultValue={email}
                                required
                                error={errors.email}
                            />
                            <CampoClave
                                nombre="clave_actual"
                                etiqueta="Contraseña"
                                autoComplete="current-password"
                                required
                                ayuda="La que creaste al registrarte."
                                error={errors.clave_actual}
                            />
                            <Boton procesando={processing}>
                                Guardar y enviar enlace
                            </Boton>
                            <Boton
                                type="button"
                                variante="secundario"
                                onClick={() => setCorrigiendo(false)}
                            >
                                Cancelar
                            </Boton>
                        </>
                    )}
                </Form>
            ) : (
                <p className="mt-8">
                    ¿Está mal escrito?{' '}
                    <button
                        type="button"
                        className={clasesEnlace}
                        onClick={() => setCorrigiendo(true)}
                    >
                        Corregir correo
                    </button>
                </p>
            )}
            <Link
                href={logout()}
                as="button"
                className={`${clasesEnlace} mt-8`}
            >
                Salir
            </Link>
        </>
    );
}
