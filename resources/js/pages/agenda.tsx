import { Head } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import Elegida from '@/components/agenda/Elegida';
import HorasLibres from '@/components/agenda/HorasLibres';
import IrAFecha from '@/components/agenda/IrAFecha';
import {
    FilaBloqueo,
    FilaCita,
    useNuevas,
} from '@/components/agenda/ListaDelDia';
import MarcoPanel from '@/layouts/MarcoPanel';
import { useActualizar } from '@/lib/actualizar';
import type {
    Ahora,
    Avisar,
    Bloqueo,
    CitaAbierta,
    CitaConDia,
    Dia,
    Lista,
} from '@/lib/agenda';
import { cierreDe, hora, horasLibres } from '@/lib/agenda';
import type { Cerrados } from '@/lib/calendario';
import { sumarDias } from '@/lib/calendario';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { agenda } from '@/routes';

type Props = {
    ahora: Ahora;
    cerrados: Cerrados;
    proximas: CitaConDia[];
    dia: Dia;
    porResolver: Lista;
    sinMarcar: Lista;
    cita: CitaAbierta | null;
    avisar: Avisar | null;
};

type Vista = 'dia' | 'libres' | 'resolver' | 'marcar' | 'canceladas';

const vivas = ['ahora', 'proximas', 'dia', 'porResolver', 'sinMarcar', 'cita'];
const POCAS = 4;

function relacion(fecha: string, hoy: string): string {
    if (fecha === hoy) {
        return 'Hoy, ';
    }

    return fecha === sumarDias(hoy, 1) ? 'Mañana, ' : '';
}

function vacio(dia: Dia): string | null {
    const cierre = cierreDe(dia);

    if (cierre === 'bloqueado') {
        return null;
    }

    return cierre === 'sin-horario' ? 'Cerrado' : 'Sin citas';
}

export default function Agenda({
    ahora,
    cerrados,
    proximas,
    dia,
    porResolver,
    sinMarcar,
    cita,
    avisar,
}: Props) {
    const sinConexion = useActualizar(vivas);
    const nuevas = useNuevas(dia);
    const [elegida, setElegida] = useState<Vista>('dia');

    const esHoy = dia.fecha === ahora.fecha;
    const { semana, numero, mes } = partesDelDia(dia.fecha);
    const otroMes = mes !== partesDelDia(ahora.fecha).mes;
    const antes = relacion(dia.fecha, ahora.fecha);
    const titulo = `${antes}${antes ? semana : mayuscula(semana)} ${numero}${otroMes ? ` de ${mes}` : ''}`;

    const filas = [
        ...dia.citas.map((c) => ({ inicio: c.inicio, cita: c })),
        ...dia.bloqueos
            .filter((b) =>
                dia.tramos.some((t) => t.inicio < b.fin && b.inicio < t.fin),
            )
            .map((bloqueo): { inicio: number; bloqueo: Bloqueo } => ({
                inicio: bloqueo.inicio,
                bloqueo,
            })),
    ].toSorted((a, b) => a.inicio - b.inicio);
    const libres =
        dia.fecha < ahora.fecha
            ? []
            : horasLibres(dia, esHoy ? ahora.minuto : 0);
    const juntos = filas.length <= POCAS;

    const vistas: { vista: Vista; texto: string; hay: boolean }[] = [
        {
            vista: 'resolver',
            texto: `Por resolver, ${porResolver.total}`,
            hay: porResolver.total > 0,
        },
        {
            vista: 'marcar',
            texto: `Falta marcar, ${sinMarcar.total}`,
            hay: sinMarcar.total > 0,
        },
        {
            vista: 'libres',
            texto: 'Horas libres',
            hay: libres.length > 0 && !juntos,
        },
        {
            vista: 'canceladas',
            texto: `Canceladas, ${dia.canceladas.length}`,
            hay: dia.canceladas.length > 0,
        },
    ];
    const visibles = vistas.filter(({ hay }) => hay);
    const vista = visibles.some((v) => v.vista === elegida) ? elegida : 'dia';
    const listas: Partial<Record<Vista, CitaConDia[]>> = {
        resolver: porResolver.citas,
        marcar: sinMarcar.citas,
        canceladas: dia.canceladas.map((c) => ({ ...c, dia: dia.fecha })),
        dia: dia.citas.length + libres.length === 0 ? proximas : undefined,
    };
    const llegada = dia.citas.find(({ id }) => id === nuevas[0]);
    const resto =
        vista === 'resolver'
            ? porResolver.total - porResolver.citas.length
            : vista === 'marcar'
              ? sinMarcar.total - sinMarcar.citas.length
              : 0;

    return (
        <MarcoPanel
            className="marco-hoy"
            lado={
                cita ? (
                    <Elegida
                        key={cita.id}
                        cita={cita}
                        sigue={cita.id === proximas[0]?.id}
                        porResolver={
                            porResolver.citas.some((c) => c.id === cita.id) ||
                            dia.citas.some(
                                (c) => c.id === cita.id && c.porResolver,
                            )
                        }
                        avisar={avisar}
                        ahora={ahora}
                    />
                ) : (
                    <p className="titulo max-lg:hidden">
                        {vacio(dia) ?? 'Cerrado'}
                    </p>
                )
            }
        >
            <Head title={titulo} />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-4">
                <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] lg:text-[min(2.375rem,2.65vw)] lg:font-medium">
                    {titulo}
                </h1>
                <IrAFecha
                    fecha={dia.fecha}
                    hoy={ahora.fecha}
                    cerrados={cerrados}
                    salto={1}
                    url={(otro) => agenda.url({ query: { dia: otro } })}
                />
            </div>
            {sinConexion && (
                <p role="status" className="mb-3 font-medium text-alerta">
                    Sin conexión desde las {hora(ahora.minuto)}.
                </p>
            )}
            {visibles.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                    {visibles.map((opcion) => (
                        <button
                            key={opcion.vista}
                            type="button"
                            aria-pressed={vista === opcion.vista}
                            onClick={() =>
                                setElegida(
                                    vista === opcion.vista
                                        ? 'dia'
                                        : opcion.vista,
                                )
                            }
                            className="pildora"
                        >
                            {opcion.texto}
                        </button>
                    ))}
                </div>
            )}
            <p role="status" className="sr-only">
                {llegada &&
                    `Cita nueva a las ${hora(llegada.inicio)}, ${llegada.paciente}.`}
            </p>
            {vista === 'dia' && filas.length > 0 && (
                <ul
                    aria-label="Citas del día"
                    className="filas"
                    style={
                        {
                            '--filas': filas.length,
                            '--fijo': visibles.length ? '21rem' : '17.4rem',
                        } as CSSProperties
                    }
                >
                    {filas.map((fila) =>
                        'cita' in fila ? (
                            <li key={`cita-${fila.cita.id}`}>
                                <FilaCita
                                    cita={{ ...fila.cita, dia: dia.fecha }}
                                    ahora={ahora}
                                    elegida={fila.cita.id === cita?.id}
                                    nueva={nuevas.includes(fila.cita.id)}
                                />
                            </li>
                        ) : (
                            <li key={`bloqueo-${fila.bloqueo.id}`}>
                                <FilaBloqueo bloqueo={fila.bloqueo} />
                            </li>
                        ),
                    )}
                </ul>
            )}
            {vista === 'dia' && dia.citas.length === 0 && vacio(dia) && (
                <p className="mt-2 mb-6 text-4xl font-medium tracking-[-0.03em] lg:sr-only">
                    {vacio(dia)}
                </p>
            )}
            {(vista === 'libres' || (vista === 'dia' && juntos)) &&
                libres.length > 0 && (
                    <div className={vista === 'dia' ? 'mt-5' : ''}>
                        <HorasLibres
                            dia={dia.fecha}
                            horas={libres}
                            citas={vista === 'dia' ? filas.length : 0}
                        />
                    </div>
                )}
            {vista === 'dia' && listas.dia && listas.dia.length > 0 && (
                <h2 className="mt-5 mb-3 text-xl text-suave">Sigue</h2>
            )}
            {listas[vista] && (
                <ul className="filas">
                    {listas[vista].map((otra) => (
                        <li key={otra.id}>
                            <FilaCita
                                cita={otra}
                                ahora={ahora}
                                elegida={otra.id === cita?.id}
                                conDia={vista !== 'canceladas'}
                            />
                        </li>
                    ))}
                </ul>
            )}
            {resto > 0 && <p className="mt-3">Y {resto} más.</p>}
        </MarcoPanel>
    );
}
