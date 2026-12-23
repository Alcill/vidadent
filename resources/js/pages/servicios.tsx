import { Form } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Selector from '@/components/Selector';
import Titulo from '@/components/Titulo';
import { duracion } from '@/lib/horas';
import { activar, crear, desactivar, guardar } from '@/routes/servicios';

type Servicio = {
    id: number;
    nombre: string;
    duracion_minutos: number;
    precio: string | null;
    activo: boolean;
};

const duraciones = [30, 60, 90, 120, 150, 180, 210, 240];

function FormularioServicio({
    servicio,
    onCerrar,
}: {
    servicio?: Servicio;
    onCerrar: () => void;
}) {
    const [minutos, setMinutos] = useState(servicio?.duracion_minutos ?? 30);
    const cambiaDuracion =
        servicio !== undefined && minutos !== servicio.duracion_minutos;

    return (
        <Form
            noValidate
            {...(servicio ? guardar.form(servicio.id) : crear.form())}
            options={{ preserveScroll: 'errors' }}
            onSuccess={onCerrar}
            className="grid gap-5 sm:grid-cols-2"
        >
            {({ errors, processing }) => (
                <>
                    <div className="sm:col-span-2">
                        <Campo
                            nombre="nombre"
                            etiqueta="Nombre"
                            maxLength={80}
                            defaultValue={servicio?.nombre}
                            autoFocus
                            required
                            error={errors.nombre}
                        />
                    </div>
                    <Selector
                        nombre="duracion_minutos"
                        etiqueta="Duración"
                        value={minutos}
                        onChange={(e) => setMinutos(Number(e.target.value))}
                        error={errors.duracion_minutos}
                    >
                        {duraciones.map((opcion) => (
                            <option key={opcion} value={opcion}>
                                {duracion(opcion)}
                            </option>
                        ))}
                    </Selector>
                    <Campo
                        nombre="precio"
                        etiqueta="Precio en Bs, opcional"
                        inputMode="decimal"
                        defaultValue={servicio?.precio ?? ''}
                        error={errors.precio}
                    />
                    <p role="status" className="empty:hidden sm:col-span-2">
                        {cambiaDuracion &&
                            'La nueva duración vale para citas nuevas. Las ya reservadas no cambian.'}
                    </p>
                    <div className="flex flex-wrap gap-3 sm:col-span-2">
                        <Boton procesando={processing}>Guardar servicio</Boton>
                        <Boton
                            type="button"
                            variante="secundario"
                            onClick={onCerrar}
                        >
                            Cancelar
                        </Boton>
                    </div>
                </>
            )}
        </Form>
    );
}

function Fila({
    servicio,
    onEditar,
}: {
    servicio: Servicio;
    onEditar: () => void;
}) {
    const estado = servicio.activo ? desactivar : activar;

    return (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
                <h2 className="text-lg font-semibold break-words">
                    {servicio.nombre}
                </h2>
                <p className="text-tinta-suave tabular-nums">
                    {duracion(servicio.duracion_minutos)},{' '}
                    {servicio.precio
                        ? `Bs ${servicio.precio.replace('.', ',')}`
                        : 'sin precio'}
                    , {servicio.activo ? 'activo' : 'inactivo'}
                </p>
            </div>
            <div className="flex gap-3">
                <Boton
                    type="button"
                    variante="secundario"
                    onClick={onEditar}
                    aria-label={`Editar ${servicio.nombre}`}
                >
                    Editar
                </Boton>
                <Form
                    {...estado.form(servicio.id)}
                    options={{ preserveScroll: 'errors' }}
                >
                    {({ processing }) => (
                        <Boton
                            variante="secundario"
                            procesando={processing}
                            aria-label={`${servicio.activo ? 'Desactivar' : 'Activar'} ${servicio.nombre}`}
                        >
                            {servicio.activo ? 'Desactivar' : 'Activar'}
                        </Boton>
                    )}
                </Form>
            </div>
        </div>
    );
}

export default function Servicios({ servicios }: { servicios: Servicio[] }) {
    const [abierto, setAbierto] = useState<number | 'nuevo' | null>(null);
    const cerrar = () => setAbierto(null);

    return (
        <div className="max-w-3xl">
            <Titulo titulo="Servicios">
                Lo que un paciente puede reservar. Los inactivos no se ofrecen.
            </Titulo>
            <div className="mt-6 mb-8">
                {abierto === 'nuevo' ? (
                    <section aria-label="Nuevo servicio">
                        <h2 className="mb-4 text-xl font-semibold">
                            Nuevo servicio
                        </h2>
                        <FormularioServicio onCerrar={cerrar} />
                    </section>
                ) : (
                    <Boton type="button" onClick={() => setAbierto('nuevo')}>
                        Nuevo servicio
                    </Boton>
                )}
            </div>
            {servicios.length === 0 ? (
                <p>Todavía no hay servicios. Crea el primero.</p>
            ) : (
                <ul className="border-t border-linea">
                    {servicios.map((servicio) => (
                        <li
                            key={servicio.id}
                            className="border-b border-linea py-4"
                        >
                            {abierto === servicio.id ? (
                                <FormularioServicio
                                    servicio={servicio}
                                    onCerrar={cerrar}
                                />
                            ) : (
                                <Fila
                                    servicio={servicio}
                                    onEditar={() => setAbierto(servicio.id)}
                                />
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
