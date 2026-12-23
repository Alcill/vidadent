import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Titulo from '@/components/Titulo';
import { update } from '@/routes/password';

type Props = { email: string; token: string };

export default function CambiarContrasena({ email, token }: Props) {
    return (
        <>
            <Titulo titulo="Crea una contraseña nueva" />
            <Form
                noValidate
                {...update.form()}
                transform={(datos) => ({ ...datos, token })}
                resetOnError={['password', 'password_confirmation']}
                className="mt-8 grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        <Campo
                            nombre="email"
                            etiqueta="Correo"
                            type="email"
                            autoComplete="username"
                            defaultValue={email}
                            readOnly
                            error={errors.email}
                        />
                        <CampoClave
                            nombre="password"
                            etiqueta="Contraseña nueva"
                            autoComplete="new-password"
                            required
                            ayuda="Al menos 8 caracteres. El personal del consultorio, al menos 12."
                            error={errors.password}
                        />
                        <CampoClave
                            nombre="password_confirmation"
                            etiqueta="Repite la contraseña"
                            autoComplete="new-password"
                            required
                            error={errors.password_confirmation}
                        />
                        <Boton procesando={processing}>
                            Guardar contraseña
                        </Boton>
                    </>
                )}
            </Form>
        </>
    );
}
