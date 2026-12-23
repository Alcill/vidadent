import { Form } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import { clasesEnlace } from '@/components/Enlace';
import Titulo from '@/components/Titulo';
import { store } from '@/routes/two-factor/login';

export default function SegundoPaso() {
    const [conRespaldo, setConRespaldo] = useState(false);

    return (
        <>
            <Titulo titulo="Segundo paso">
                {conRespaldo
                    ? 'Escribe uno de los códigos de respaldo que guardaste.'
                    : 'Escribe el código de 6 dígitos de tu aplicación de autenticación.'}
            </Titulo>
            <Form
                noValidate
                key={conRespaldo ? 'respaldo' : 'codigo'}
                {...store.form()}
                resetOnError
                className="mt-8 grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        {conRespaldo ? (
                            <Campo
                                nombre="recovery_code"
                                etiqueta="Código de respaldo"
                                autoComplete="off"
                                required
                                error={errors.recovery_code}
                            />
                        ) : (
                            <Campo
                                nombre="code"
                                etiqueta="Código"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                required
                                className="tracking-[0.3em] tabular-nums"
                                error={errors.code}
                            />
                        )}
                        <Boton procesando={processing}>Continuar</Boton>
                    </>
                )}
            </Form>
            <button
                type="button"
                className={`${clasesEnlace} mt-8`}
                onClick={() => setConRespaldo(!conRespaldo)}
            >
                {conRespaldo
                    ? 'Usar el código de la aplicación'
                    : 'Usar un código de respaldo'}
            </button>
        </>
    );
}
