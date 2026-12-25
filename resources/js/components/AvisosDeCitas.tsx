import { Form, router } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import Interruptor from '@/components/Interruptor';
import { cancelar, correo, reservas } from '@/routes/mi-cuenta/avisos';

export type Avisos = {
    correo: string;
    pendiente: string | null;
    reservas: boolean;
};

export default function AvisosDeCitas({ avisos }: { avisos: Avisos }) {
    const [email, setEmail] = useState(avisos.correo);
    const [guardando, setGuardando] = useState(false);
    const cambia = email.trim().toLowerCase() !== avisos.correo;

    return (
        <div className="grid min-w-0 gap-6 *:min-w-0">
            <Interruptor
                nombre="reservas"
                etiqueta="Avisarme de cada reserva y cancelación"
                activo={avisos.reservas}
                disabled={guardando}
                onChange={(activo) =>
                    router.patch(
                        reservas.url(),
                        { reservas: activo },
                        {
                            preserveScroll: true,
                            onStart: () => setGuardando(true),
                            onFinish: () => setGuardando(false),
                        },
                    )
                }
            />
            {avisos.pendiente && (
                <div className="rounded-fila bg-velo p-5">
                    <p>
                        Falta confirmar{' '}
                        <strong className="wrap-anywhere">
                            {avisos.pendiente}
                        </strong>
                        .
                    </p>
                    <p className="mt-1 mb-4">
                        Abre el enlace que te enviamos. Vence en 60 minutos.
                    </p>
                    <Form noValidate {...cancelar.form()}>
                        {({ processing }) => (
                            <Boton variante="velo" procesando={processing}>
                                Cancelar cambio
                            </Boton>
                        )}
                    </Form>
                </div>
            )}
            <Form
                noValidate
                {...correo.form()}
                options={{ preserveScroll: true }}
                onSuccess={() => setEmail(avisos.correo)}
                className="grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        <Campo
                            nombre="correo_avisos"
                            etiqueta="Llegan a"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            error={errors.correo_avisos}
                        />
                        {cambia && (
                            <>
                                <CampoClave
                                    nombre="clave_avisos"
                                    etiqueta="Contraseña actual"
                                    autoComplete="current-password"
                                    required
                                    error={errors.clave_avisos}
                                />
                                <Boton procesando={processing}>
                                    Cambiar correo
                                </Boton>
                            </>
                        )}
                    </>
                )}
            </Form>
        </div>
    );
}
