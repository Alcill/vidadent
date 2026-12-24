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
                className="alto formulario"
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
                        <Boton tamano="alto" procesando={processing}>
                            Continuar
                        </Boton>
                    </>
                )}
            </Form>
        </MarcoCuenta>
    );
}
