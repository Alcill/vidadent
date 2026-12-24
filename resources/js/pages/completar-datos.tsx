import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Casilla from '@/components/Casilla';
import Enlace from '@/components/Enlace';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { logout } from '@/routes';
import { guardar } from '@/routes/completar-datos';

export default function CompletarDatos({ nombre }: { nombre: string }) {
    return (
        <MarcoCuenta
            titulo="Falta tu celular"
            pie={
                <Enlace href={logout()} as="button">
                    Salir
                </Enlace>
            }
        >
            <Form noValidate {...guardar.form()} className="alto formulario">
                {({ errors, processing }) => (
                    <>
                        <Campo
                            nombre="nombre"
                            etiqueta="Nombre"
                            autoComplete="name"
                            defaultValue={nombre}
                            required
                            error={errors.nombre}
                        />
                        <Campo
                            nombre="telefono"
                            etiqueta="Celular"
                            type="tel"
                            autoComplete="tel"
                            required
                            error={errors.telefono}
                        />
                        <Casilla
                            nombre="acepta_mensajes"
                            etiqueta="Acepto que el consultorio me escriba sobre mis citas."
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
