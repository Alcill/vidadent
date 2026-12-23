import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Enlace from '@/components/Enlace';
import Titulo from '@/components/Titulo';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function OlvideContrasena() {
    return (
        <>
            <Titulo titulo="Olvidé mi contraseña">
                Te enviaremos un enlace para crear una nueva. También sirve si
                siempre entraste con Google.
            </Titulo>
            <Form noValidate {...email.form()} className="mt-8 grid gap-5">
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
                        <Boton procesando={processing}>Enviar enlace</Boton>
                    </>
                )}
            </Form>
            <p className="mt-8">
                <Enlace href={login()}>Volver a ingresar</Enlace>
            </p>
        </>
    );
}
