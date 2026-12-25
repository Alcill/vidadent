import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import CampoClave from '@/components/CampoClave';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { store } from '@/routes/password/confirm';

export default function ConfirmarContrasena() {
    return (
        <MarcoCuenta titulo="Confirma tu contraseña">
            <Form
                noValidate
                {...store.form()}
                resetOnError
                className="acceso-formulario"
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
                        <Boton procesando={processing}>Continuar</Boton>
                    </>
                )}
            </Form>
        </MarcoCuenta>
    );
}
