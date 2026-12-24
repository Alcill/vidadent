import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Casilla from '@/components/Casilla';
import Enlace from '@/components/Enlace';
import IngresoGoogle from '@/components/IngresoGoogle';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { registro } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

export default function Ingresar({ conGoogle }: { conGoogle: boolean }) {
    return (
        <MarcoCuenta
            titulo="Ingresar"
            pie={
                <>
                    <Enlace href={registro()}>Crear cuenta</Enlace>
                    <Enlace href={request()}>Olvidé mi contraseña</Enlace>
                </>
            }
        >
            {conGoogle && <IngresoGoogle texto="Ingresar con Google" />}
            <Form
                noValidate
                {...store.form()}
                resetOnError={['password']}
                className="alto formulario"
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
                        <Casilla nombre="remember" etiqueta="Recordarme" />
                        <Boton tamano="alto" procesando={processing}>
                            Ingresar
                        </Boton>
                    </>
                )}
            </Form>
        </MarcoCuenta>
    );
}
