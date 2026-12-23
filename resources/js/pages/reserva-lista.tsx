import { Form, Head, Link } from '@inertiajs/react';
import Boton from '@/components/Boton';
import CampoClave from '@/components/CampoClave';
import CitaGrande from '@/components/cita/CitaGrande';
import DatosContacto from '@/components/DatosContacto';
import Muela from '@/components/Muela';
import type { Datos } from '@/components/reserva/PasoDatos';
import type { Cita, Contacto } from '@/lib/citas';
import { misCitas, portada, reservar } from '@/routes';
import { guardar } from '@/routes/registro';

type Props = {
    cita: Cita;
    enlace: string;
    whatsapp: string | null;
    contacto: Contacto;
    tieneCuenta: boolean;
    datos: Datos | null;
};

const enlaceClaro =
    'inline-flex min-h-11 items-center font-semibold underline decoration-1 underline-offset-4 hover:decoration-2';

function CrearCuenta({ datos }: { datos: Datos }) {
    return (
        <section
            aria-labelledby="crear"
            className="w-full self-end rounded-control bg-fondo p-6 text-tinta sm:p-9"
        >
            <h2
                id="crear"
                className="font-titular text-3xl leading-[1.05] tracking-[-0.02em]"
            >
                Crear mi cuenta con estos datos
            </h2>
            <p className="mt-3 mb-6 text-tinta-suave">
                {datos.nombre},{' '}
                <span className="break-all">{datos.correo}</span>. Solo falta
                una contraseña. Vas a ver esta cita en tu cuenta y la próxima
                vez reservas en menos pasos.
            </p>
            <Form
                noValidate
                {...guardar.form()}
                transform={(claves) => ({
                    ...claves,
                    nombre: datos.nombre,
                    telefono: datos.telefono,
                    email: datos.correo,
                })}
                resetOnError
                className="grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        <CampoClave
                            nombre="password"
                            etiqueta="Contraseña"
                            autoComplete="new-password"
                            required
                            ayuda="Al menos 8 caracteres."
                            error={errors.password}
                        />
                        <CampoClave
                            nombre="password_confirmation"
                            etiqueta="Repite la contraseña"
                            autoComplete="new-password"
                            required
                            error={
                                errors.password_confirmation ??
                                errors.email ??
                                errors.telefono ??
                                errors.nombre
                            }
                        />
                        <Boton
                            procesando={processing}
                            className="min-h-14 text-lg"
                        >
                            Crear mi cuenta
                        </Boton>
                    </>
                )}
            </Form>
        </section>
    );
}

export default function ReservaLista({
    cita,
    enlace,
    whatsapp,
    contacto,
    tieneCuenta,
    datos,
}: Props) {
    return (
        <div className="cierre sobre-tinta min-h-dvh bg-tinta text-blanco">
            <Head title="Tu cita está reservada" />
            <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:pt-6 lg:pb-16">
                <header>
                    <Link
                        href={portada()}
                        className="inline-flex min-h-11 items-center rounded-sm font-marca text-2xl font-black uppercase"
                    >
                        Vidadent
                    </Link>
                </header>
                <main className="grid grow gap-14 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-20">
                    <div className="flex flex-col justify-between gap-12">
                        <h1 className="cierre-dato font-titular text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.98] tracking-[-0.03em] text-balance">
                            Tu cita está reservada
                        </h1>
                        <div
                            className="cierre-dato"
                            style={{ animationDelay: '90ms' }}
                        >
                            <CitaGrande cita={cita} />
                            <p className="mt-4 max-w-prose text-niebla">
                                Te enviamos un correo con un enlace para verla o
                                cancelarla.
                            </p>
                            <DatosContacto
                                contacto={{ ...contacto, whatsapp: null }}
                            />
                            <div className="mt-2 flex flex-wrap gap-x-8">
                                {tieneCuenta ? (
                                    <Link
                                        href={misCitas()}
                                        className={enlaceClaro}
                                    >
                                        Ver mis citas
                                    </Link>
                                ) : (
                                    <a href={enlace} className={enlaceClaro}>
                                        Ver mi cita
                                    </a>
                                )}
                                {whatsapp && (
                                    <a
                                        href={whatsapp}
                                        rel="noreferrer"
                                        className={enlaceClaro}
                                    >
                                        Avisar por WhatsApp
                                    </a>
                                )}
                                <Link href={reservar()} className={enlaceClaro}>
                                    Reservar otra
                                </Link>
                            </div>
                        </div>
                    </div>
                    {datos ? (
                        <CrearCuenta datos={datos} />
                    ) : (
                        <Muela className="hidden h-[min(72dvh,42rem)] w-auto self-end justify-self-center lg:block" />
                    )}
                </main>
            </div>
        </div>
    );
}
