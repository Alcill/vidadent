import { Form, Link } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Casilla from '@/components/Casilla';
import { clasesEnlace } from '@/components/Enlace';
import Titulo from '@/components/Titulo';
import { logout } from '@/routes';
import { guardar } from '@/routes/completar-datos';

export default function CompletarDatos({ nombre }: { nombre: string }) {
    return (
        <>
            <Titulo titulo="Falta tu teléfono">
                El consultorio lo necesita para ubicarte si cambia algo.
            </Titulo>
            <Form noValidate {...guardar.form()} className="mt-8 grid gap-5">
                {({ errors, processing }) => (
                    <>
                        <Campo
                            nombre="nombre"
                            etiqueta="Nombre completo"
                            autoComplete="name"
                            defaultValue={nombre}
                            required
                            error={errors.nombre}
                        />
                        <Campo
                            nombre="telefono"
                            etiqueta="Teléfono"
                            type="tel"
                            autoComplete="tel"
                            required
                            ayuda="8 dígitos si es de Bolivia. De otro país, empieza con +."
                            error={errors.telefono}
                        />
                        <Casilla
                            nombre="acepta_mensajes"
                            etiqueta="Acepto que el consultorio me escriba sobre mis citas. Es opcional."
                        />
                        <Boton procesando={processing}>
                            Guardar y continuar
                        </Boton>
                    </>
                )}
            </Form>
            <Link
                href={logout()}
                as="button"
                className={`${clasesEnlace} mt-8`}
            >
                Salir
            </Link>
        </>
    );
}
