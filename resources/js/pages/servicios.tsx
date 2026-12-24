import { Form } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import Selector from '@/components/Selector';
import MarcoAjustes from '@/layouts/MarcoAjustes';
import { duracion } from '@/lib/citas';
import { cn } from '@/lib/utils';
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
                        {cambiaDuracion && 'Las citas ya agendadas no cambian.'}
                    </p>
                    <div className="flex flex-wrap gap-3 *:flex-1 sm:col-span-2">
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

function Fila({
    servicio,
    onEditar,
}: {
    servicio: Servicio;
    onEditar: () => void;
}) {
    const estado = servicio.activo ? desactivar : activar;

    return (
        <div
            className={cn(
                'fila gap-x-5 gap-y-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto]',
                !servicio.activo && 'text-tenue',
            )}
        >
            <div className="min-w-0">
                <h2 className="text-2xl leading-tight font-semibold tracking-[-0.02em] break-words lg:text-[1.6875rem]">
                    {servicio.nombre}
                </h2>
                <p className="mt-0.5 text-suave tabular-nums">
                    {[
                        duracion(servicio.duracion_minutos),
                        servicio.precio &&
                            `Bs ${servicio.precio.replace('.', ',')}`,
                        !servicio.activo && 'inactivo',
                    ]
                        .filter(Boolean)
                        .join(', ')}
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Boton
                    type="button"
                    variante="velo"
                    onClick={onEditar}
                    aria-label={`Editar ${servicio.nombre}`}
                    className="min-h-12 px-5 text-lg"
                >
                    Editar
                </Boton>
                <Form
                    {...estado.form(servicio.id)}
                    options={{ preserveScroll: 'errors' }}
                >
                    {({ processing }) => (
                        <Boton
                            variante="velo"
                            procesando={processing}
                            aria-label={`${servicio.activo ? 'Desactivar' : 'Activar'} ${servicio.nombre}`}
                            className="min-h-12 min-w-32 px-5 text-lg"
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
        <MarcoAjustes titulo="Servicios">
            <ul className="filas mb-4">
                {servicios.map((servicio) => (
                    <li key={servicio.id}>
                        {abierto === servicio.id ? (
                            <div className="fila py-5">
                                <FormularioServicio
                                    servicio={servicio}
                                    onCerrar={cerrar}
                                />
                            </div>
                        ) : (
                            <Fila
                                servicio={servicio}
                                onEditar={() => setAbierto(servicio.id)}
                            />
                        )}
                    </li>
                ))}
            </ul>
            {abierto === 'nuevo' ? (
                <section aria-label="Nuevo servicio" className="fila py-5">
                    <FormularioServicio onCerrar={cerrar} />
                </section>
            ) : (
                <Boton
                    type="button"
                    tamano="medio"
                    className="lg:mt-auto"
                    onClick={() => setAbierto('nuevo')}
                >
                    Nuevo servicio
                </Boton>
            )}
        </MarcoAjustes>
    );
}
