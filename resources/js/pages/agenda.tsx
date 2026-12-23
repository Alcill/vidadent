import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import Anotar from '@/components/agenda/Anotar';
import CitaAbierta from '@/components/agenda/CitaAbierta';
import LineaDelDia from '@/components/agenda/LineaDelDia';
import NavegarFechas from '@/components/agenda/NavegarFechas';
import Pendientes from '@/components/agenda/Pendientes';
import QuienViene from '@/components/agenda/QuienViene';
import Boton from '@/components/Boton';
import { clasesEnlace } from '@/components/Enlace';
import Hoja from '@/components/Hoja';
import MarcoOdontologo from '@/layouts/MarcoOdontologo';
import { useActualizar } from '@/lib/actualizar';
import type {
    Ahora,
    Avisar,
    CitaAbierta as DatosCita,
    CitaConDia,
    Dia,
    Lista,
} from '@/lib/agenda';
import { cierreDe, hora, rangoDe } from '@/lib/agenda';
import { diaLargo, mayuscula, partesDelDia } from '@/lib/citas';
import type { Servicio } from '@/lib/citas';
import { usePanel } from '@/lib/panel';
import { horarios } from '@/routes';

type Props = {
    ahora: Ahora;
    proximas: CitaConDia[];
    dia: Dia;
    porResolver: Lista;
    sinMarcar: Lista;
    cita: DatosCita | null;
    servicios: Servicio[];
    avisar: Avisar | null;
};

const vivas = ['ahora', 'proximas', 'dia', 'porResolver', 'sinMarcar', 'cita'];

function mensaje(dia: Dia, pasado: boolean): string | null {
    const cierre = cierreDe(dia);
    const { semana } = partesDelDia(dia.fecha);

    if (cierre === 'sin-horario') {
        return `Cerrado. Los ${semana.replace(/o$/, 'os')} no atiendes.`;
    }

    if (cierre === 'bloqueado') {
        const motivo = dia.bloqueos.find((b) => b.motivo)?.motivo;

        return `Bloqueado todo el día.${motivo ? ` ${motivo}.` : ''}`;
    }

    if (dia.citas.length > 0) {
        return null;
    }

    return pasado
        ? 'No hubo citas.'
        : 'Sin citas. Toca una hora para anotar la primera.';
}

export default function Agenda({
    ahora,
    proximas,
    dia,
    porResolver,
    sinMarcar,
    cita,
    servicios,
    avisar,
}: Props) {
    const panel = usePanel();
    const sinConexion = useActualizar(vivas);
    const [tocada, setTocada] = useState<CitaConDia | null>(cita);
    const [ultimaHora, setUltimaHora] = useState(panel.anotar ?? '');
    const [veces, setVeces] = useState(0);

    const esHoy = dia.fecha === ahora.fecha;
    const pasado = dia.fecha < ahora.fecha;
    const cierre = cierreDe(dia);
    const rango = cierre && dia.citas.length === 0 ? null : rangoDe([dia]);
    const aviso = mensaje(dia, pasado);
    const basica =
        tocada && (panel.cita === null || String(tocada.id) === panel.cita)
            ? tocada
            : cita;
    const detalle = cita && cita.id === basica?.id ? cita : null;

    if (cita && cita !== tocada) {
        setTocada(cita);
    }

    const abrir = (otra: CitaConDia) => {
        setTocada(otra);
        panel.abrirCita(otra);
    };
    const anotar = (cuando = '') => {
        setUltimaHora(cuando);
        setVeces(veces + 1);
        panel.abrirAnotar(cuando);
    };
    const { semana, numero, mes } = partesDelDia(dia.fecha);

    return (
        <MarcoOdontologo
            onAnotar={() => anotar()}
            columna={
                <QuienViene
                    otroDia={dia.fecha !== ahora.fecha}
                    proximas={proximas}
                    ahora={ahora}
                    onAbrir={abrir}
                />
            }
        >
            <Head title={`Agenda, ${semana} ${numero}`} />
            <NavegarFechas
                vista="dia"
                fecha={dia.fecha}
                hoy={ahora.fecha}
                titulo={`${esHoy ? 'Hoy, ' : ''}${esHoy ? semana : mayuscula(semana)} ${numero} de ${mes}`}
                accion={
                    <Boton
                        id="anotar"
                        type="button"
                        onClick={() => anotar()}
                        className="min-h-14 px-6 text-lg max-lg:hidden"
                    >
                        Anotar cita
                    </Boton>
                }
            />
            {sinConexion && (
                <p role="status" className="mt-1 font-medium">
                    Sin conexión. Esto es de las {hora(ahora.minuto)}.
                </p>
            )}
            <Pendientes
                tipo="resolver"
                lista={porResolver}
                hoy={ahora.fecha}
                onAbrir={abrir}
            />
            <Pendientes
                tipo="marcar"
                lista={sinMarcar}
                hoy={ahora.fecha}
                onAbrir={abrir}
            />
            {aviso && (
                <p className="mt-6 max-w-xl text-2xl font-semibold text-balance">
                    {aviso}
                </p>
            )}
            {cierre && (
                <Link
                    href={horarios()}
                    className={`${clasesEnlace} mt-2 inline-flex min-h-11 items-center text-tinta`}
                >
                    Revisar días y bloqueos
                </Link>
            )}
            {rango && (
                <div className="mt-4">
                    <LineaDelDia
                        dia={dia}
                        rango={rango}
                        minuto={esHoy ? ahora.minuto : null}
                        pasado={pasado}
                        irAAhora={porResolver.total === 0}
                        onAbrir={(otra) => abrir({ ...otra, dia: dia.fecha })}
                        onAnotar={(minuto) => anotar(hora(minuto))}
                    />
                </div>
            )}
            {dia.canceladas.length > 0 && (
                <section className="mt-10">
                    <h2 className="text-lg font-semibold">Canceladas</h2>
                    <ul className="mt-2 border-t border-linea">
                        {dia.canceladas.map((otra) => (
                            <li key={otra.id} className="border-b border-linea">
                                <button
                                    type="button"
                                    id={`cita-${otra.id}`}
                                    onClick={() =>
                                        abrir({ ...otra, dia: dia.fecha })
                                    }
                                    className="flex min-h-12 w-full items-baseline gap-4 px-3 py-2.5 text-left text-tinta-suave hover:underline sm:px-4"
                                >
                                    <span className="font-medium tabular-nums line-through">
                                        {hora(otra.inicio)}
                                    </span>
                                    <span className="min-w-0 break-words">
                                        {otra.paciente}, {otra.servicio}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <Hoja
                abierta={panel.cita !== null}
                titulo="Cita"
                onCerrar={panel.cerrar}
            >
                {basica && (
                    <CitaAbierta
                        key={basica.id}
                        basica={basica}
                        cita={detalle}
                        avisar={avisar}
                        ahora={ahora}
                    />
                )}
            </Hoja>
            <Hoja
                abierta={panel.anotar !== null}
                titulo="Anotar una cita"
                onCerrar={panel.cerrar}
            >
                {(panel.anotar !== null || veces > 0) && (
                    <Anotar
                        key={veces}
                        servicios={servicios}
                        dia={pasado ? ahora.fecha : dia.fecha}
                        hora={ultimaHora}
                        hoy={ahora.fecha}
                    />
                )}
            </Hoja>
            <p className="sr-only">{mayuscula(diaLargo(dia.fecha))}</p>
        </MarcoOdontologo>
    );
}
