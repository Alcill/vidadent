import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Casilla from '@/components/Casilla';
import Enlace from '@/components/Enlace';
import IngresoGoogle from '@/components/IngresoGoogle';
import Titulo from '@/components/Titulo';
import { login } from '@/routes';
import { guardar } from '@/routes/registro';

export default function Registro({ conGoogle }: { conGoogle: boolean }) {
    return (
        <>
            <Titulo titulo="Crea tu cuenta" />
            <div className="mt-8">
                {conGoogle && <IngresoGoogle texto="Continuar con Google" />}
                <Form
                    noValidate
                    {...guardar.form()}
                    resetOnError={['password', 'password_confirmation']}
                    className="grid gap-5"
                >
                    {({ errors, processing }) => (
                        <>
                            <Campo
                                nombre="nombre"
                                etiqueta="Nombre completo"
                                autoComplete="name"
                                required
                                error={errors.nombre}
                            />
                            <Campo
                                nombre="email"
                                etiqueta="Correo"
                                type="email"
                                autoComplete="username"
                                required
                                error={errors.email}
                            />
                            <Campo
                                nombre="telefono"
                                etiqueta="Teléfono"
                                type="tel"
                                autoComplete="tel"
                                required
                                ayuda="8 dígitos si es de Bolivia. De otro país, empieza con +."
                                error={errors.telefono}
                            />
                            <CampoClave
                                nombre="password"
                                etiqueta="Contraseña"
                                autoComplete="new-password"
                                required
                                ayuda="Al menos 8 caracteres."
                                error={errors.password}
                            />
                            <CampoClave
                                nombre="password_confirmation"
                                etiqueta="Repite la contraseña"
                                autoComplete="new-password"
                                required
                                error={errors.password_confirmation}
                            />
                            <Casilla
                                nombre="acepta_mensajes"
                                etiqueta="Acepto que el consultorio me escriba sobre mis citas. Es opcional."
                            />
                            <Boton procesando={processing}>Crear cuenta</Boton>
                        </>
                    )}
                </Form>
            </div>
            <p className="mt-8">
                ¿Ya tienes cuenta? <Enlace href={login()}>Ingresa</Enlace>
            </p>
        </>
    );
}
