import { Head, Link } from '@inertiajs/react';
import IrAFecha from '@/components/agenda/IrAFecha';
import SemanaAEscala from '@/components/agenda/SemanaAEscala';
import SemanaEnTiras from '@/components/agenda/SemanaEnTiras';
import { BotonEnlace } from '@/components/Boton';
import Muela from '@/components/Muela';
import Escritorio from '@/layouts/Escritorio';
import { useActualizar } from '@/lib/actualizar';
import type { Ahora, CitaConDia, Dia } from '@/lib/agenda';
import { diaCorto, hora } from '@/lib/agenda';
import type { Cerrados } from '@/lib/calendario';
import { partesDelDia } from '@/lib/citas';
import { escalaDe } from '@/lib/escala';
import { agenda, horarios } from '@/routes';
import { semana } from '@/routes/agenda';

type Props = {
    ahora: Ahora;
    cerrados: Cerrados;
    proximas: CitaConDia[];
    fecha: string;
    dias: Dia[];
};

const vivas = ['ahora', 'proximas', 'dias'];

function QuienSigue({ cita, ahora }: { cita: CitaConDia; ahora: Ahora }) {
    const cuando =
        cita.dia !== ahora.fecha
            ? diaCorto(cita.dia, ahora.fecha)
            : cita.inicio <= ahora.minuto
              ? 'Ahora'
              : 'Sigue';

    return (
        <Link
            href={agenda({ query: { dia: cita.dia, cita: cita.id } })}
            className="quien-sigue"
        >
            <span className="text-lg text-suave">{cuando}</span>
            <span className="quien-sigue-hora">{hora(cita.inicio)}</span>
            <span className="quien-sigue-nombre">{cita.paciente}</span>
        </Link>
    );
}

export default function AgendaSemana({
    ahora,
    cerrados,
    proximas,
    fecha,
    dias,
}: Props) {
    const sinConexion = useActualizar(vivas);
    const domingo = dias[6];
    const visibles =
        domingo.tramos.length + domingo.citas.length === 0
            ? dias.slice(0, 6)
            : dias;
    const escala = escalaDe(visibles);
    const primero = partesDelDia(dias[0].fecha);
    const ultimo = partesDelDia(dias[6].fecha);
    const [desde, hasta] =
        primero.mes === ultimo.mes
            ? [`${primero.numero} al ${ultimo.numero}`, primero.mes]
            : [
                  `${primero.numero} ${primero.mesCorto}`,
                  `al ${ultimo.numero} ${ultimo.mesCorto}`,
              ];

    return (
        <Escritorio className="semana">
            <Head title={`Semana, ${desde} ${hasta}`} />
            <div className="semana-lado">
                <IrAFecha
                    fecha={fecha}
                    hoy={ahora.fecha}
                    cerrados={cerrados}
                    salto={7}
                    url={(dia) => semana.url({ query: { dia } })}
                />
                <h1>
                    <span>{desde}</span> <span>{hasta}</span>
                </h1>
                {sinConexion && (
                    <p role="status" className="mt-2 font-medium text-alerta">
                        Sin conexión desde las {hora(ahora.minuto)}.
                    </p>
                )}
                <Muela aria-hidden className="semana-muela" />
                {proximas[0] && <QuienSigue cita={proximas[0]} ahora={ahora} />}
            </div>
            {escala ? (
                <>
                    <div className="vidrio marco-panel lg:hidden">
                        <SemanaEnTiras
                            dias={visibles}
                            rango={escala.rango}
                            ahora={ahora}
                        />
                    </div>
                    <SemanaAEscala
                        dias={visibles}
                        escala={escala}
                        ahora={ahora}
                        sigue={proximas[0]?.id}
                    />
                </>
            ) : (
                <div className="grid content-center justify-items-center gap-6 py-10">
                    <p className="text-4xl font-medium">Sin horario</p>
                    <BotonEnlace href={horarios()} variante="velo">
                        Horarios
                    </BotonEnlace>
                </div>
            )}
        </Escritorio>
    );
}
