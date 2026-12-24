import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Enlace from '@/components/Enlace';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function OlvideContrasena() {
    return (
        <MarcoCuenta
            titulo="Contraseña nueva"
            pie={<Enlace href={login()}>Volver</Enlace>}
        >
            <Form noValidate {...email.form()} className="alto formulario">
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
                        <Boton tamano="alto" procesando={processing}>
                            Enviarme un enlace
                        </Boton>
                    </>
                )}
            </Form>
        </MarcoCuenta>
    );
}
