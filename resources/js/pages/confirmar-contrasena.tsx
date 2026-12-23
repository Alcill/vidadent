import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import CampoClave from '@/components/CampoClave';
import Titulo from '@/components/Titulo';
import { store } from '@/routes/password/confirm';

export default function ConfirmarContrasena() {
    return (
        <>
            <Titulo titulo="Confirma tu contraseña">
                Es para proteger los ajustes de seguridad de tu cuenta.
            </Titulo>
            <Form
                noValidate
                {...store.form()}
                resetOnError
                className="mt-8 grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        <CampoClave
                            nombre="password"
                            etiqueta="Contraseña"
                            autoComplete="current-password"
                            required
                            error={errors.password}
                        />
                        <Boton procesando={processing}>Confirmar</Boton>
                    </>
                )}
            </Form>
        </>
    );
}
