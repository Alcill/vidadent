import { Head, Link, router } from '@inertiajs/react';
import Boton from '@/components/Boton';
import NavegarFechas from '@/components/agenda/NavegarFechas';
import QuienViene from '@/components/agenda/QuienViene';
import SemanaAEscala from '@/components/agenda/SemanaAEscala';
import SemanaEnTiras from '@/components/agenda/SemanaEnTiras';
import MarcoOdontologo from '@/layouts/MarcoOdontologo';
import { useActualizar } from '@/lib/actualizar';
import type { Ahora, CitaConDia, Dia } from '@/lib/agenda';
import { rangoDe } from '@/lib/agenda';
import { partesDelDia } from '@/lib/citas';
import { agenda, horarios } from '@/routes';

type Props = {
    ahora: Ahora;
    proximas: CitaConDia[];
    fecha: string;
    dias: Dia[];
};

const vivas = ['ahora', 'proximas', 'dias'];

export default function AgendaSemana({ ahora, proximas, fecha, dias }: Props) {
    const sinConexion = useActualizar(vivas);
    const rango = rangoDe(dias);
    const primero = partesDelDia(dias[0].fecha);
    const ultimo = partesDelDia(dias[6].fecha);
    const titulo = `${primero.numero}${primero.mes === ultimo.mes ? '' : ` de ${primero.mes}`} al ${ultimo.numero} de ${ultimo.mes}`;

    const anotar = () =>
        router.visit(agenda({ query: { dia: ahora.fecha, anotar: '1' } }));

    return (
        <MarcoOdontologo
            angosta
            onAnotar={anotar}
            columna={
                <QuienViene
                    chica
                    proximas={proximas}
                    ahora={ahora}
                    onAbrir={({ id, dia }) =>
                        router.visit(agenda({ query: { dia, cita: id } }))
                    }
                />
            }
        >
            <Head title={`Semana del ${titulo}`} />
            <NavegarFechas
                vista="semana"
                fecha={fecha}
                hoy={ahora.fecha}
                titulo={titulo}
                accion={
                    <Boton
                        type="button"
                        onClick={anotar}
                        className="min-h-14 px-6 text-lg max-lg:hidden"
                    >
                        Anotar cita
                    </Boton>
                }
            />
            {sinConexion && (
                <p role="status" className="mt-1 font-medium">
                    Sin conexión. Las citas pueden haber cambiado.
                </p>
            )}
            {rango ? (
                <>
                    <SemanaEnTiras dias={dias} rango={rango} ahora={ahora} />
                    <SemanaAEscala dias={dias} rango={rango} ahora={ahora} />
                </>
            ) : (
                <p className="mt-6 text-2xl font-semibold">
                    No tienes horario esta semana.{' '}
                    <Link
                        href={horarios()}
                        className="underline underline-offset-4"
                    >
                        Cargar tu horario
                    </Link>
                </p>
            )}
        </MarcoOdontologo>
    );
}
