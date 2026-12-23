import { Form } from '@inertiajs/react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Enlace from '@/components/Enlace';
import IngresoGoogle from '@/components/IngresoGoogle';
import type { Eleccion } from '@/lib/citas';
import { login, registro } from '@/routes';
import { datos as enviarDatos } from '@/routes/reservar';

export type Datos = { nombre: string; telefono: string; correo: string };

type Props = { datos: Datos | null; eleccion: Eleccion; conGoogle: boolean };

export default function PasoDatos({ datos, eleccion, conGoogle }: Props) {
    return (
        <div className="max-w-lg">
            {conGoogle && <IngresoGoogle texto="Continuar con Google" />}
            <Form
                noValidate
                action={enviarDatos.url({ query: eleccion })}
                method="post"
                className="grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        <Campo
                            nombre="nombre"
                            etiqueta="Nombre completo"
                            autoComplete="name"
                            defaultValue={datos?.nombre}
                            required
                            error={errors.nombre}
                        />
                        <Campo
                            nombre="telefono"
                            etiqueta="Teléfono"
                            type="tel"
                            autoComplete="tel"
                            defaultValue={datos?.telefono}
                            required
                            ayuda="8 dígitos si es de Bolivia. De otro país, empieza con +."
                            error={errors.telefono}
                        />
                        <Campo
                            nombre="correo"
                            etiqueta="Correo"
                            type="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            defaultValue={datos?.correo}
                            required
                            ayuda="Te enviamos un código para comprobar que es tuyo."
                            error={errors.correo}
                        />
                        <p className="text-tinta-suave">
                            Usamos estos datos solo para tu cita y para avisarte
                            sobre ella.
                        </p>
                        <Boton
                            procesando={processing}
                            className="min-h-14 text-lg"
                        >
                            Enviar código
                        </Boton>
                    </>
                )}
            </Form>
            <p className="mt-8 border-t border-linea pt-6">
                Con cuenta te saltas estos datos la próxima vez.{' '}
                <Enlace href={login()}>Ingresa</Enlace> o{' '}
                <Enlace href={registro()}>crea tu cuenta</Enlace> y sigues con
                esta misma cita.
            </p>
        </div>
    );
}
