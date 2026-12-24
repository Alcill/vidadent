import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Casilla from '@/components/Casilla';
import Enlace from '@/components/Enlace';
import IngresoGoogle from '@/components/IngresoGoogle';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { login } from '@/routes';
import { guardar } from '@/routes/registro';

export default function Registro({ conGoogle }: { conGoogle: boolean }) {
    return (
        <MarcoCuenta
            titulo="Crear cuenta"
            pie={<Enlace href={login()}>Ya tengo cuenta</Enlace>}
        >
            {conGoogle && <IngresoGoogle texto="Continuar con Google" />}
            <Form
                noValidate
                {...guardar.form()}
                resetOnError={['password', 'password_confirmation']}
                className="formulario lg:grid-cols-2"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="lg:col-span-2">
                            <Campo
                                nombre="nombre"
                                etiqueta="Nombre"
                                autoComplete="name"
                                required
                                error={errors.nombre}
                            />
                        </div>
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
                            etiqueta="Celular"
                            type="tel"
                            autoComplete="tel"
                            required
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
                        <div className="lg:col-span-2">
                            <Casilla
                                nombre="acepta_mensajes"
                                etiqueta="Acepto que el consultorio me escriba sobre mis citas."
                            />
                        </div>
                        <Boton
                            tamano="alto"
                            procesando={processing}
                            className="lg:col-span-2"
                        >
                            Crear cuenta
                        </Boton>
                    </>
                )}
            </Form>
        </MarcoCuenta>
    );
}
