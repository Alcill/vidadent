import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Casilla from '@/components/Casilla';
import Enlace from '@/components/Enlace';
import IngresoGoogle from '@/components/IngresoGoogle';
import Titulo from '@/components/Titulo';
import { registro } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

export default function Ingresar({ conGoogle }: { conGoogle: boolean }) {
    return (
        <>
            <Titulo titulo="Ingresar" />
            <div className="mt-8">
                {conGoogle && <IngresoGoogle texto="Ingresar con Google" />}
                <Form
                    noValidate
                    {...store.form()}
                    resetOnError={['password']}
                    className="grid gap-5"
                >
                    {({ errors, processing }) => (
                        <>
                            <Campo
                                nombre="email"
                                etiqueta="Correo"
                                type="email"
                                autoComplete="username"
                                required
                                error={errors.email}
                            />
                            <CampoClave
                                nombre="password"
                                etiqueta="Contraseña"
                                autoComplete="current-password"
                                required
                                error={errors.password}
                            />
                            <Casilla
                                nombre="remember"
                                etiqueta="Mantener mi sesión en este equipo"
                            />
                            <Boton procesando={processing}>Ingresar</Boton>
                        </>
                    )}
                </Form>
            </div>
            <div className="mt-8 grid gap-3">
                <p>
                    <Enlace href={request()}>Olvidé mi contraseña</Enlace>
                </p>
                <p>
                    ¿Es tu primera vez?{' '}
                    <Enlace href={registro()}>Crea tu cuenta</Enlace>
                </p>
            </div>
        </>
    );
}
