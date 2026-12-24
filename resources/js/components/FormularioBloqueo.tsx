import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import Boton from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoFecha from '@/components/CampoFecha';
import type { Choque } from '@/components/DialogoChoque';
import DialogoChoque from '@/components/DialogoChoque';
import Selector from '@/components/Selector';
import type { Cerrados } from '@/lib/calendario';
import { esFecha } from '@/lib/calendario';
import { horas } from '@/lib/horas';
import { cn } from '@/lib/utils';
import { crear } from '@/routes/bloqueos';

const tipos = {
    horas: 'Unas horas',
    dia: 'Un día',
    dias: 'Varios días',
};

type Props = { hoy: string; cerrados: Cerrados };

export default function FormularioBloqueo({ hoy, cerrados }: Props) {
    const form = useForm({
        tipo: 'horas' as keyof typeof tipos,
        fecha: '',
        ultima_fecha: '',
        desde: '08:00',
        hasta: '12:00',
        motivo: '',
    });
    const { data, setData, errors } = form;

    const [choque, setChoque] = useState<Choque | null>(null);

    const enviar = (confirmadas: number[] = []) => {
        form.transform((datos) => ({ ...datos, confirmadas }));
        form.post(crear.url(), {
            preserveScroll: ({ props }) => !props.aviso,
            onSuccess: ({ props }) => {
                setChoque((props.choque as Choque | null) ?? null);

                if (!props.choque) {
                    form.reset();
                }
            },
        });
    };

    return (
        <form
            noValidate
            className="formulario flex-1 content-center"
            onSubmit={(e) => {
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
            <div
                role="group"
                aria-label="Qué bloqueas"
                className="flex flex-wrap gap-2"
            >
                {Object.entries(tipos).map(([valor, texto]) => (
                    <button
                        key={valor}
                        type="button"
                        aria-pressed={data.tipo === valor}
                        onClick={() =>
                            setData('tipo', valor as keyof typeof tipos)
                        }
                        className="pildora"
                    >
                        {texto}
                    </button>
                ))}
            </div>
            <div
                className={cn(
                    'grid gap-5',
                    data.tipo === 'dias' && 'sm:grid-cols-2',
                )}
            >
                <CampoFecha
                    nombre="fecha"
                    etiqueta={data.tipo === 'dias' ? 'Desde' : 'Día'}
                    valor={data.fecha}
                    hoy={hoy}
                    min={hoy}
                    cerrados={cerrados}
                    onCambiar={(fecha) => setData('fecha', fecha)}
                    error={errors.fecha}
                />
                {data.tipo === 'dias' && (
                    <CampoFecha
                        nombre="ultima_fecha"
                        etiqueta="Hasta"
                        valor={data.ultima_fecha}
                        hoy={hoy}
                        min={
                            esFecha(data.fecha) && data.fecha > hoy
                                ? data.fecha
                                : hoy
                        }
                        cerrados={cerrados}
                        onCambiar={(fecha) => setData('ultima_fecha', fecha)}
                        error={errors.ultima_fecha}
                    />
                )}
            </div>
            {data.tipo === 'horas' && (
                <div className="grid grid-cols-2 gap-5">
                    <Selector
                        nombre="desde"
                        etiqueta="Desde"
                        value={data.desde}
                        onChange={(e) => setData('desde', e.target.value)}
                        error={errors.desde}
                    >
                        {horas.map((hora) => (
                            <option key={hora}>{hora}</option>
                        ))}
                    </Selector>
                    <Selector
                        nombre="hasta"
                        etiqueta="Hasta"
                        value={data.hasta}
                        onChange={(e) => setData('hasta', e.target.value)}
                        error={errors.hasta}
                    >
                        {horas.map((hora) => (
                            <option key={hora}>{hora}</option>
                        ))}
                    </Selector>
                </div>
            )}
            <Campo
                nombre="motivo"
                etiqueta="Motivo, opcional"
                maxLength={120}
                value={data.motivo}
                onChange={(e) => setData('motivo', e.target.value)}
                error={errors.motivo}
            />
            <Boton tamano="medio" procesando={form.processing}>
                Bloquear
            </Boton>
        </form>
    );
}
