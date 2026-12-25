import { Form, router } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Interruptor from '@/components/Interruptor';
import Tiempo from '@/components/Tiempo';
import MarcoAjustes from '@/layouts/MarcoAjustes';
import type { Servicio } from '@/lib/duraciones';
import { useDuraciones } from '@/lib/duraciones';
import { activar, crear, desactivar, guardar } from '@/routes/servicios';

type Props = { servicios: Servicio[] };

const NUEVA = 30;

function FormularioServicio({
    servicio,
    minutos,
    onCerrar,
}: {
    servicio?: Servicio;
    minutos?: number;
    onCerrar: () => void;
}) {
    const [duracion, setDuracion] = useState(minutos ?? NUEVA);

    return (
        <Form
            noValidate
            {...(servicio ? guardar.form(servicio.id) : crear.form())}
            transform={(datos) => ({ ...datos, duracion_minutos: duracion })}
            options={{ preserveScroll: true, preserveState: true }}
            onSuccess={onCerrar}
            className="servicio-formulario"
        >
            {({ errors, processing }) => (
                <>
                    <Campo
                        nombre="nombre"
                        etiqueta="Nombre"
                        maxLength={80}
                        defaultValue={servicio?.nombre}
                        autoFocus
                        required
                        error={errors.nombre ?? errors.duracion_minutos}
                    />
                    <Campo
                        nombre="precio"
                        etiqueta="Precio en Bs, opcional"
                        inputMode="decimal"
                        autoComplete="off"
                        defaultValue={servicio?.precio?.replace('.', ',') ?? ''}
                        error={errors.precio}
                    />
                    {!servicio && (
                        <Tiempo
                            nombre="servicio nuevo"
                            minutos={duracion}
                            onCambiar={setDuracion}
                        />
                    )}
                    <div className="flex gap-2.5">
                        <Boton procesando={processing}>Guardar</Boton>
                        <Boton type="button" variante="velo" onClick={onCerrar}>
                            Cancelar
                        </Boton>
                    </div>
                </>
            )}
        </Form>
    );
}

export default function Servicios({ servicios }: Props) {
    const [abierto, setAbierto] = useState<number | 'nuevo' | null>(null);
    const [avisado, setAvisado] = useState<number | null>(null);
    const [orden] = useState(() => servicios.map(({ id }) => id));
    const { minutosDe, falloDe, cambiar } = useDuraciones(servicios);
    const cerrar = () => setAbierto(null);

    const lugar = ({ id }: Servicio) =>
        orden.includes(id) ? orden.indexOf(id) : orden.length;
    const enSuLugar = servicios.toSorted((a, b) => lugar(a) - lugar(b));

    const prender = ({ id }: Servicio, activo: boolean) =>
        router
            .optimistic<Props>((props) => ({
                servicios: props.servicios.map((s) =>
                    s.id === id ? { ...s, activo } : s,
                ),
            }))
            .post(
                (activo ? activar : desactivar).url(id),
                {},
                { preserveScroll: true, preserveState: true },
            );

    return (
        <MarcoAjustes titulo="Servicios" className="servicios">
            <ul className="renglones">
                {enSuLugar.map((servicio) => {
                    const { id, nombre, precio, activo } = servicio;
                    const minutos = minutosDe(servicio);
                    const fallo = falloDe(id);

                    return (
                        <li
                            key={id}
                            className="servicio"
                            data-apagado={!activo || undefined}
                        >
                            {abierto === id ? (
                                <FormularioServicio
                                    servicio={servicio}
                                    minutos={minutos}
                                    onCerrar={cerrar}
                                />
                            ) : (
                                <>
                                    <div className="servicio-nombre">
                                        <button
                                            type="button"
                                            aria-label={`Editar ${nombre}`}
                                            onClick={() => setAbierto(id)}
                                        >
                                            {nombre}
                                            {precio && (
                                                <span>
                                                    Bs{' '}
                                                    {precio.replace('.', ',')}
                                                </span>
                                            )}
                                        </button>
                                        {fallo ? (
                                            <p
                                                role="alert"
                                                className="text-error"
                                            >
                                                {fallo}
                                            </p>
                                        ) : (
                                            avisado === id && (
                                                <p role="status">
                                                    Las citas ya agendadas no
                                                    cambian
                                                </p>
                                            )
                                        )}
                                    </div>
                                    <Tiempo
                                        nombre={nombre}
                                        minutos={minutos}
                                        onCambiar={(nuevos) => {
                                            cambiar(id, nuevos);
                                            setAvisado(avisado ?? id);
                                        }}
                                    />
                                    <Interruptor
                                        etiqueta={nombre}
                                        activo={activo}
                                        onChange={(prendido) =>
                                            prender(servicio, prendido)
                                        }
                                    />
                                </>
                            )}
                        </li>
                    );
                })}
                {abierto === 'nuevo' && (
                    <li className="servicio">
                        <FormularioServicio onCerrar={cerrar} />
                    </li>
                )}
            </ul>
            {abierto !== 'nuevo' && (
                <Boton
                    type="button"
                    variante="velo"
                    className="nuevo-servicio"
                    onClick={() => setAbierto('nuevo')}
                >
                    Nuevo servicio
                </Boton>
            )}
        </MarcoAjustes>
    );
}
