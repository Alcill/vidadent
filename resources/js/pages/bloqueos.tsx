import { router } from '@inertiajs/react';
import { useState } from 'react';
import type { Modo } from '@/components/bloqueos/DiaElegido';
import DiaElegido from '@/components/bloqueos/DiaElegido';
import FlechasDeMes from '@/components/FlechasDeMes';
import Mes from '@/components/Mes';
import MarcoAjustes from '@/layouts/MarcoAjustes';
import type { Bloqueo, Rango } from '@/lib/bloqueos';
import { cubre, rangoCorto } from '@/lib/bloqueos';
import type { Cerrados } from '@/lib/calendario';
import { diaDeLaSemana, ULTIMA } from '@/lib/calendario';
import { mayuscula, partesDelDia } from '@/lib/citas';
import { quitar } from '@/routes/bloqueos';

type Props = { bloqueos: Bloqueo[]; hoy: string; cerrados: Cerrados };

function tipoDe(suyos: Bloqueo[]): 'entero' | 'parcial' | undefined {
    if (suyos.length === 0) {
        return undefined;
    }

    return suyos.some((b) => b.horas === null) ? 'entero' : 'parcial';
}

export default function Bloqueos({ bloqueos, hoy, cerrados }: Props) {
    const [cursor, setCursor] = useState(hoy);
    const [modo, setModo] = useState<Modo>('dia');
    const [rango, setRango] = useState<Rango>({ primero: hoy, ultimo: hoy });
    const [quitando, setQuitando] = useState(false);
    const { mes, ano } = partesDelDia(cursor);
    const completo = rango.primero !== rango.ultimo;
    const limites = { cursor, min: hoy, max: ULTIMA, onCursor: setCursor };
    const enElDia = (fecha: string) => bloqueos.filter((b) => cubre(b, fecha));

    const elegir = (fecha: string) => {
        setCursor(fecha);

        if (modo === 'dias' && !completo && fecha !== rango.primero) {
            const [primero, ultimo] = [rango.primero, fecha].toSorted();
            setRango({ primero, ultimo });

            return;
        }

        setRango({ primero: fecha, ultimo: fecha });
    };

    const volverAlDia = () => {
        setModo('dia');
        setRango({ primero: rango.primero, ultimo: rango.primero });
    };

    const sacar = ({ id }: Bloqueo) =>
        router
            .optimistic<Props>((props) => ({
                bloqueos: props.bloqueos.filter((b) => b.id !== id),
            }))
            .delete(quitar.url(id), {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setQuitando(true),
                onFinish: () => setQuitando(false),
            });

    return (
        <MarcoAjustes titulo="Bloqueos" className="bloqueos">
            <div className="bloqueos-mes">
                <div className="flex items-center gap-2.5 pb-3">
                    <h2 aria-live="polite" className="titulo-panel mr-auto">
                        {mayuscula(mes)} {ano}
                    </h2>
                    <FlechasDeMes {...limites} />
                </div>
                <div className="mes-grande">
                    <Mes
                        {...limites}
                        className="mes-grande-tabla"
                        hoy={hoy}
                        elegido={(fecha) => cubre(rango, fecha)}
                        detalle={(fecha) => {
                            const suyos = enElDia(fecha);
                            const tipo = tipoDe(suyos);
                            const cerrado = cerrados.semana.includes(
                                diaDeLaSemana(fecha),
                            );
                            const horas = suyos
                                .flatMap((b) =>
                                    b.horas ? [b.horas.join(' a ')] : [],
                                )
                                .join(' y ');

                            return {
                                dice: [
                                    cerrado && 'cerrado',
                                    tipo === 'entero' && 'bloqueado',
                                    tipo === 'parcial' &&
                                        `bloqueado de ${horas}`,
                                ],
                                datos: {
                                    'data-cerrado': cerrado ? '' : undefined,
                                    'data-bloqueo': tipo,
                                },
                            };
                        }}
                        onElegir={elegir}
                    />
                </div>
            </div>
            <div className="bloqueos-lado">
                <DiaElegido
                    modo={modo}
                    rango={rango}
                    completo={completo}
                    otroMes={cursor.slice(0, 7) !== rango.primero.slice(0, 7)}
                    hoy={hoy}
                    bloqueos={enElDia(rango.primero)}
                    quitando={quitando}
                    onModo={(nuevo) =>
                        nuevo === 'dia' ? volverAlDia() : setModo(nuevo)
                    }
                    onQuitar={sacar}
                    onListo={volverAlDia}
                />
                {bloqueos.length > 0 && (
                    <section
                        aria-labelledby="bloqueados"
                        className="bloqueados"
                    >
                        <h2 id="bloqueados">Bloqueados</h2>
                        <ul
                            aria-labelledby="bloqueados"
                            tabIndex={bloqueos.length > 2 ? 0 : undefined}
                        >
                            {bloqueos.map((bloqueo) => (
                                <li key={bloqueo.id}>
                                    <p>
                                        {rangoCorto(bloqueo, hoy)}
                                        {(bloqueo.horas || bloqueo.motivo) && (
                                            <span>
                                                {[
                                                    bloqueo.horas?.join(' a '),
                                                    bloqueo.motivo,
                                                ]
                                                    .filter(Boolean)
                                                    .join(', ')}
                                            </span>
                                        )}
                                    </p>
                                    <button
                                        type="button"
                                        aria-label={`Quitar bloqueo, ${bloqueo.cuando}`}
                                        disabled={quitando}
                                        onClick={() => sacar(bloqueo)}
                                        className="enlace"
                                    >
                                        Quitar
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </MarcoAjustes>
    );
}
