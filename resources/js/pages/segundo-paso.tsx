import { Form } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import MarcoCuenta from '@/layouts/MarcoCuenta';
import { store } from '@/routes/two-factor/login';

export default function SegundoPaso() {
    const [conRespaldo, setConRespaldo] = useState(false);

    return (
        <MarcoCuenta
            titulo="Escribe el código"
            pie={
                <button
                    type="button"
                    className="enlace"
                    onClick={() => setConRespaldo(!conRespaldo)}
                >
                    {conRespaldo
                        ? 'Usar la aplicación'
                        : 'Usar un código de respaldo'}
                </button>
            }
        >
            <Form
                noValidate
                key={conRespaldo ? 'respaldo' : 'codigo'}
                {...store.form()}
                resetOnError
                className="alto formulario"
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
                                etiqueta="6 dígitos de tu aplicación"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                required
                                className="tracking-[0.3em] tabular-nums"
                                error={errors.code}
                            />
                        )}
                        <Boton tamano="alto" procesando={processing}>
                            Continuar
                        </Boton>
                    </>
                )}
            </Form>
        </MarcoCuenta>
    );
}
