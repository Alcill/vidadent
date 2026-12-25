import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import type { Choque } from '@/components/DialogoChoque';
import DialogoChoque from '@/components/DialogoChoque';
import Selector from '@/components/Selector';
import type { Bloqueo, Rango } from '@/lib/bloqueos';
import { rangoCorto } from '@/lib/bloqueos';
import { sumarDias } from '@/lib/calendario';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { horas } from '@/lib/horas';
import { crear } from '@/routes/bloqueos';

export type Modo = 'dia' | 'horas' | 'dias';

type Props = {
    modo: Modo;
    rango: Rango;
    completo: boolean;
    otroMes: boolean;
    hoy: string;
    bloqueos: Bloqueo[];
    quitando: boolean;
    onModo: (modo: Modo) => void;
    onQuitar: (bloqueo: Bloqueo) => void;
    onListo: () => void;
};

function cuantos({ primero, ultimo }: Rango): number {
    let dias = 1;

    for (let dia = primero; dia < ultimo; dia = sumarDias(dia, 1)) {
        dias++;
    }

    return dias;
}

export default function DiaElegido({
    modo,
    rango,
    completo,
    otroMes,
    hoy,
    bloqueos,
    quitando,
    onModo,
    onQuitar,
    onListo,
}: Props) {
    const form = useForm({ desde: '08:00', hasta: '12:00', motivo: '' });
    const { data, setData } = form;
    const errores = form.errors as Record<string, string | undefined>;
    const [choque, setChoque] = useState<Choque | null>(null);

    const { primero, ultimo } = rango;
    const { numero, semana, mes } = partesDelDia(primero);
    const entero = bloqueos.find((b) => b.horas === null);
    const parciales = bloqueos.filter((b) => b.horas !== null);
    const error =
        errores.fecha ?? errores.ultima_fecha ?? errores.motivo ?? errores.tipo;

    const enviar = (confirmadas: number[] = []) => {
        form.transform((datos) => ({
            ...datos,
            tipo: modo,
            fecha: primero,
            ultima_fecha: ultimo,
            confirmadas,
        }));
        form.post(crear.url(), {
            preserveScroll: true,
            preserveState: true,
            onSuccess: ({ props }) => {
                setChoque((props.choque as Choque | null) ?? null);

                if (!props.choque) {
                    form.reset();
                    onListo();
                }
            },
        });
    };

    const motivo = (
        <input
            aria-label="Motivo, opcional"
            placeholder="Motivo, opcional"
            autoComplete="off"
            maxLength={120}
            value={data.motivo}
            onChange={(e) => setData('motivo', e.target.value)}
            className="campo"
        />
    );

    const volver = (
        <Boton type="button" variante="velo" onClick={() => onModo('dia')}>
            Volver
        </Boton>
    );

    return (
        <form
            noValidate
            className="dia-elegido"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                enviar();
            }}
        >
            <DialogoChoque
                choque={choque}
                procesando={form.processing}
                onCerrar={() => setChoque(null)}
                onConfirmar={({ citas }) => enviar(citas.map((c) => c.id))}
            />
            {modo === 'dias' && completo ? (
                <p className="dia-elegido-rango" aria-live="polite">
                    {mayuscula(rangoCorto(rango, hoy))}
                </p>
            ) : (
                <p aria-live="polite" className="dia-elegido-fecha">
                    <span>{mayuscula(semana)}</span>{' '}
                    <span className="cifra">{numero}</span>{' '}
                    <span
                        className={
                            otroMes ? 'text-[1.75rem] leading-tight' : 'sr-only'
                        }
                    >
                        de {mes}
                    </span>
                </p>
            )}
            {modo === 'dia' &&
                !entero &&
                parciales.map((parcial) => (
                    <p key={parcial.id} className="font-medium">
                        Bloqueado de {parcial.horas?.join(' a ')}
                    </p>
                ))}
            {error && (
                <p role="alert" className="font-medium text-error">
                    {error}
                </p>
            )}
            <div className="dia-elegido-botones">
                {modo === 'dia' && entero && (
                    <>
                        {(entero.motivo ||
                            entero.primero !== entero.ultimo) && (
                            <p>
                                {[
                                    entero.motivo,
                                    entero.primero !== entero.ultimo &&
                                        `Del ${rangoCorto(entero, hoy)}`,
                                ]
                                    .filter(Boolean)
                                    .join('. ')}
                            </p>
                        )}
                        <Boton
                            type="button"
                            procesando={quitando}
                            onClick={() => onQuitar(entero)}
                        >
                            Quitar bloqueo
                        </Boton>
                    </>
                )}
                {modo === 'dia' && !entero && (
                    <>
                        {motivo}
                        <Boton procesando={form.processing}>
                            Bloquear el día
                        </Boton>
                        <Boton
                            type="button"
                            variante="velo"
                            onClick={() => onModo('horas')}
                        >
                            Solo unas horas
                        </Boton>
                        <Boton
                            type="button"
                            variante="velo"
                            onClick={() => onModo('dias')}
                        >
                            Varios días
                        </Boton>
                    </>
                )}
                {modo === 'horas' && (
                    <>
                        <div className="grid grid-cols-2 gap-2.5">
                            {(['desde', 'hasta'] as const).map((lado) => (
                                <Selector
                                    key={lado}
                                    nombre={lado}
                                    etiqueta={mayuscula(lado)}
                                    autoFocus={lado === 'desde'}
                                    value={data[lado]}
                                    onChange={(e) =>
                                        setData(lado, e.target.value)
                                    }
                                    aria-invalid={
                                        errores[lado] ? true : undefined
                                    }
                                >
                                    {horas.map((hora) => (
                                        <option key={hora}>{hora}</option>
                                    ))}
                                </Selector>
                            ))}
                        </div>
                        {(errores.desde ?? errores.hasta) && (
                            <p role="alert" className="font-medium text-error">
                                {errores.desde ?? errores.hasta}
                            </p>
                        )}
                        {motivo}
                        <Boton procesando={form.processing}>
                            Bloquear esas horas
                        </Boton>
                        {volver}
                    </>
                )}
                {modo === 'dias' && (
                    <>
                        {completo ? (
                            <>
                                {motivo}
                                <Boton procesando={form.processing}>
                                    Bloquear {cuantos(rango)} días
                                </Boton>
                            </>
                        ) : (
                            <p role="status" className="text-xl font-medium">
                                Toca el último día
                            </p>
                        )}
                        {volver}
                    </>
                )}
            </div>
        </form>
    );
}
