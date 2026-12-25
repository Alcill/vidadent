import { Head } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Elegida from '@/components/agenda/Elegida';
import Franja from '@/components/agenda/Franja';
import HorasLibres from '@/components/agenda/HorasLibres';
import IrAFecha from '@/components/agenda/IrAFecha';
import {
    FilaBloqueo,
    FilaCita,
    useNuevas,
    useServicioDebajo,
} from '@/components/agenda/ListaDelDia';
import Escritorio from '@/layouts/Escritorio';
import { useActualizar } from '@/lib/actualizar';
import type {
    Ahora,
    Avisar,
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

type Vista =
    | 'dia'
    | 'pasadas'
    | 'libres'
    | 'resolver'
    | 'marcar'
    | 'canceladas';

const vivas = ['ahora', 'proximas', 'dia', 'porResolver', 'sinMarcar', 'cita'];
const ENTRAN = 7;

function relacion(fecha: string, hoy: string): string {
    if (fecha === hoy) {
        return 'Hoy, ';
    }

    return fecha === sumarDias(hoy, 1) ? 'Mañana, ' : '';
}

function vacio(dia: Dia): string {
    const cierre = cierreDe(dia);

    return cierre === null
        ? 'Sin citas'
        : cierre === 'bloqueado'
          ? 'Bloqueado'
          : 'Cerrado';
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
    const sinConexion = useActualizar(vivas, cita?.id);
    const nuevas = useNuevas(dia);
    const [pedida, setPedida] = useState<Vista>('dia');
    const lista = useRef<HTMLUListElement>(null);

    const esHoy = dia.fecha === ahora.fecha;
    const { semana, numero, mes } = partesDelDia(dia.fecha);
    const otroMes = mes !== partesDelDia(ahora.fecha).mes;
    const antes = relacion(dia.fecha, ahora.fecha);
    const titulo = `${semana} ${numero}${otroMes ? ` de ${mes}` : ''}`;

    const enElDia = dia.citas.map((c) => ({ ...c, dia: dia.fecha }));
    const falta = enElDia.filter((c) => !esHoy || c.fin > ahora.minuto);
    const pasadas = esHoy
        ? enElDia.filter((c) => c.fin <= ahora.minuto).toReversed()
        : [];
    const bloqueos = dia.bloqueos.filter(
        (b) =>
            (!esHoy || b.fin > ahora.minuto) &&
            dia.tramos.some((t) => t.inicio < b.fin && b.inicio < t.fin),
    );
    const libres =
        dia.fecha < ahora.fecha
            ? []
            : horasLibres(dia, esHoy ? ahora.minuto : 0);

    const vistas: { vista: Vista; texto: string; hay: number }[] = [
        {
            vista: 'resolver',
            texto: `Por resolver, ${porResolver.total}`,
            hay: porResolver.total,
        },
        {
            vista: 'marcar',
            texto: `Falta marcar, ${sinMarcar.total}`,
            hay: sinMarcar.total,
        },
        { vista: 'pasadas', texto: 'Ya pasaron', hay: pasadas.length },
        { vista: 'libres', texto: 'Horas libres', hay: libres.length },
        {
            vista: 'canceladas',
            texto: `Canceladas, ${dia.canceladas.length}`,
            hay: dia.canceladas.length,
        },
    ];
    const visibles = vistas.filter(({ hay }) => hay > 0);
    const vista = visibles.some((v) => v.vista === pedida) ? pedida : 'dia';
    const sinNada = vista === 'dia' && falta.length === 0;
    const citas: (CitaConDia & { porResolver?: boolean })[] = {
        dia: sinNada ? proximas : falta,
        pasadas,
        libres: [],
        resolver: porResolver.citas,
        marcar: sinMarcar.citas,
        canceladas: dia.canceladas.map((c) => ({ ...c, dia: dia.fecha })),
    }[vista];
    const resto =
        { resolver: porResolver.total, marcar: sinMarcar.total }[
            vista as string
        ] ?? 0;
    const llegada = dia.citas.find(({ id }) => id === nuevas[0]);

    useServicioDebajo(lista);

    // La elegida siempre se ve
    useEffect(() => {
        const fila = lista.current?.querySelector('[aria-current]');

        if (window.matchMedia('(min-width: 64rem)').matches) {
            fila?.scrollIntoView({ block: 'nearest' });
        }
    }, [cita?.id, vista, dia.fecha]);

    return (
        <Escritorio className="hoy">
            <Head title={mayuscula(`${antes}${titulo}`)} />
            {cita ? (
                <Elegida
                    key={cita.id}
                    cita={cita}
                    sigue={cita.id === proximas[0]?.id}
                    porResolver={
                        porResolver.citas.some((c) => c.id === cita.id) ||
                        dia.citas.some((c) => c.id === cita.id && c.porResolver)
                    }
                    avisar={avisar}
                    ahora={ahora}
                />
            ) : (
                <p className="hoy-vacio">{vacio(dia)}</p>
            )}
            <section aria-label="Citas" className="vidrio hoy-panel">
                <div className="hoy-cabeza">
                    <h1>
                        {antes && <span className="lg:sr-only">{antes}</span>}
                        <span className={antes && 'max-lg:lowercase'}>
                            {mayuscula(titulo)}
                        </span>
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
                    <div className="hoy-vistas">
                        {visibles.map((opcion) => (
                            <button
                                key={opcion.vista}
                                type="button"
                                aria-pressed={vista === opcion.vista}
                                onClick={() =>
                                    setPedida(
                                        vista === opcion.vista
                                            ? 'dia'
                                            : opcion.vista,
                                    )
                                }
                                className="pildora"
                                data-sin-franja={
                                    ['pasadas', 'libres'].includes(
                                        opcion.vista,
                                    ) || undefined
                                }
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
                {vista === 'dia' && bloqueos.length > 0 && (
                    <ul
                        aria-label="Bloqueos"
                        className="mb-1.5 grid gap-1.5 lg:hidden"
                    >
                        {bloqueos.map((bloqueo) => (
                            <li key={bloqueo.id}>
                                <FilaBloqueo bloqueo={bloqueo} />
                            </li>
                        ))}
                    </ul>
                )}
                {sinNada && citas.length > 0 && (
                    <h2 className="pb-2 text-suave">Sigue</h2>
                )}
                {citas.length > 0 && (
                    <div className="hoy-lista">
                        <ul
                            ref={lista}
                            aria-label="Citas del día"
                            data-larga={citas.length > ENTRAN || undefined}
                        >
                            {citas.map((otra) => (
                                <li key={otra.id}>
                                    <FilaCita
                                        cita={otra}
                                        ahora={ahora}
                                        elegida={otra.id === cita?.id}
                                        nueva={nuevas.includes(otra.id)}
                                        conDia={
                                            sinNada ||
                                            vista === 'resolver' ||
                                            vista === 'marcar'
                                        }
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                {vista === 'libres' && (
                    <HorasLibres dia={dia.fecha} horas={libres} />
                )}
                {resto > citas.length && (
                    <p className="pt-3">Y {resto - citas.length} más.</p>
                )}
            </section>
            <Franja dia={dia} ahora={ahora} elegida={cita?.id} />
        </Escritorio>
    );
}
