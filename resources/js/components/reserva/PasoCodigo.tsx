import { Form, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Boton from '@/components/Boton';
import { Notas } from '@/components/Campo';
import { clasesEnlace } from '@/components/Enlace';
import { urlReserva } from '@/lib/citas';
import type { Eleccion } from '@/lib/citas';
import { cn } from '@/lib/utils';
import { codigo, reenviar } from '@/routes/reservar';

type Props = { correo: string; espera: number; eleccion: Eleccion };

function Reenviar({ espera, eleccion }: Omit<Props, 'correo'>) {
    const [faltan, setFaltan] = useState(espera);

    useEffect(() => {
        const reloj = setInterval(
            () => setFaltan((antes) => Math.max(0, antes - 1)),
            1000,
        );

        return () => clearInterval(reloj);
    }, []);

    if (faltan > 0) {
        return (
            <span className="tabular-nums">
                Puedes pedir otro en {faltan} s.
            </span>
        );
    }

    return (
        <Link
            href={reenviar.url({ query: eleccion })}
            method="post"
            as="button"
            className={cn(clasesEnlace, 'min-h-11')}
        >
            Enviar otro código
        </Link>
    );
}

export default function PasoCodigo({ correo, espera, eleccion }: Props) {
    return (
        <div className="max-w-lg">
            <p className="mb-8 text-lg">
                Lo enviamos a <strong className="break-all">{correo}</strong>.
                Vence en 10 minutos.{' '}
                <Link
                    href={urlReserva({ ...eleccion, paso: 'datos' })}
                    preserveState
                    className={clasesEnlace}
                >
                    Cambiar el correo
                </Link>
            </p>
            <Form
                noValidate
                action={codigo.url({ query: eleccion })}
                method="post"
                resetOnError
                className="grid gap-5"
            >
                {({ errors, processing }) => (
                    <>
                        <div>
                            <label
                                htmlFor="codigo"
                                className="mb-1.5 block font-medium"
                            >
                                Código de 6 números
                            </label>
                            <input
                                id="codigo"
                                name="codigo"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={7}
                                required
                                aria-invalid={errors.codigo ? true : undefined}
                                aria-describedby={
                                    errors.codigo ? 'codigo-error' : undefined
                                }
                                onInput={(evento) => {
                                    const { value, form } =
                                        evento.currentTarget;

                                    if (/^\d{6}$/.test(value.trim())) {
                                        form?.requestSubmit();
                                    }
                                }}
                                className="h-24 w-full rounded-control border border-borde bg-blanco text-center font-titular text-5xl tracking-[0.18em] tabular-nums aria-invalid:border-error sm:h-28 sm:text-6xl"
                            />
                            <Notas nombre="codigo" error={errors.codigo} />
                        </div>
                        <Boton
                            procesando={processing}
                            className="min-h-14 text-lg"
                        >
                            Reservar cita
                        </Boton>
                    </>
                )}
            </Form>
            <p className="mt-6 text-tinta-suave">
                Si no llega, mira en correo no deseado.{' '}
                <Reenviar key={espera} espera={espera} eleccion={eleccion} />
            </p>
        </div>
    );
}
