import { Form } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Enlace from '@/components/Enlace';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { logout } from '@/routes';
import { corregir } from '@/routes/correo';
import { send } from '@/routes/verification';

export default function VerificarCorreo({ email }: { email: string }) {
    const [corrigiendo, setCorrigiendo] = useState(false);

    return (
        <MarcoCuenta
            titulo="Revisa tu correo"
            pie={
                <Enlace href={logout()} as="button">
                    Salir
                </Enlace>
            }
        >
            {corrigiendo ? (
                <Form
                    noValidate
                    {...corregir.form()}
                    resetOnError={['clave_actual']}
                    onSuccess={() => setCorrigiendo(false)}
                    className="alto formulario"
                >
                    {({ errors, processing }) => (
                        <>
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
                                error={errors.clave_actual}
                            />
                            <Boton tamano="alto" procesando={processing}>
                                Enviar enlace
                            </Boton>
                            <button
                                type="button"
                                className="enlace justify-self-center"
                                onClick={() => setCorrigiendo(false)}
                            >
                                Volver
                            </button>
                        </>
                    )}
                </Form>
            ) : (
                <div className="grid flex-1 content-center gap-8">
                    <p className="text-2xl leading-snug lg:text-4xl">
                        Abre el enlace que enviamos a{' '}
                        <strong className="font-semibold break-words text-blanco">
                            {email}
                        </strong>
                        .
                    </p>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                        <Form noValidate {...send.form()} className="grid">
                            {({ processing }) => (
                                <Boton
                                    variante="velo"
                                    tamano="medio"
                                    procesando={processing}
                                >
                                    Enviar otro
                                </Boton>
                            )}
                        </Form>
                        <Boton
                            type="button"
                            variante="velo"
                            tamano="medio"
                            onClick={() => setCorrigiendo(true)}
                        >
                            Corregir correo
                        </Boton>
                    </div>
                </div>
            )}
        </MarcoCuenta>
    );
}
