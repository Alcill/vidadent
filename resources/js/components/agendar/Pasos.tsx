import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Calendario from '@/components/agendar/Calendario';
import FechaGrande from '@/components/agendar/FechaGrande';
import { PasoHora, PasoHoras } from '@/components/agendar/PasoHora';
import Servicios from '@/components/agendar/Servicios';
import { Error } from '@/components/Avisos';
import { BotonWhatsapp } from '@/components/Boton';
import Titulo from '@/components/Titulo';
import Marco from '@/layouts/Marco';
import { mayuscula, partesDelDia } from '@/lib/citas';
import type { Servicio } from '@/lib/citas';
import { useFocoDelPaso } from '@/lib/recorrido';
import type { EnElDia, Ir, Recorrido } from '@/lib/recorrido';

type Props = {
    recorrido: Recorrido;
    ir: Ir;
    servicios?: Servicio[];
    detalle?: string;
    whatsapp?: string | null;
    inicio?: string;
    barra?: ReactNode;
    children: ReactNode;
};

function Pronto({
    recorrido,
    ir,
    whatsapp,
}: {
    recorrido: EnElDia;
    ir: Ir;
    whatsapp?: string | null;
}) {
    const { pronto, eleccion, calendario } = recorrido;

    if (!pronto) {
        return (
            <div className="grid gap-4 lg:mt-auto">
                <p className="text-2xl font-medium lg:text-4xl">
                    No quedan días libres.
                </p>
                {whatsapp && (
                    <BotonWhatsapp href={whatsapp} variante="blanco" />
                )}
            </div>
        );
    }

    const { semana, numero, mes } = partesDelDia(pronto.dia);
    const cerca = calendario.dias[0].fecha.slice(0, 7);
    const deOtroMes = !pronto.dia.startsWith(cerca);

    return (
        <Link
            href={ir({ servicio: eleccion.servicio, ...pronto })}
            preserveState
            className="boton boton-azul justify-start rounded-[1.75rem] px-4.5 py-3 text-left font-normal max-lg:text-base lg:mt-auto lg:px-7.5 lg:py-6 lg:text-[1.375rem]"
        >
            <span>
                Lo más pronto
                <span className="block text-2xl font-semibold tracking-[-0.03em] tabular-nums lg:mt-1 lg:text-[min(2.625rem,2.9vw)]">
                    {mayuscula(semana)} {numero}
                    {deOtroMes && ` de ${mes}`}, {pronto.hora}
                </span>
            </span>
        </Link>
    );
}

export default function Pasos({
    recorrido,
    ir,
    servicios,
    detalle,
    whatsapp,
    inicio,
    barra,
    children,
}: Props) {
    const { paso, eleccion, avisoPaso } = recorrido;
    const titulo = useFocoDelPaso<HTMLHeadingElement>(paso);
    const servicio =
        detalle ??
        servicios?.find(({ id }) => id === eleccion.servicio)?.nombre;

    return (
        <Marco
            inicio={inicio}
            barra={barra}
            className={barra ? 'con-barra escritorio' : undefined}
            lado={
                paso === 'dia' ? (
                    <>
                        <Titulo ref={titulo}>Elige el día</Titulo>
                        <Pronto
                            recorrido={recorrido}
                            ir={ir}
                            whatsapp={whatsapp}
                        />
                    </>
                ) : (
                    <FechaGrande
                        ref={titulo}
                        dia={recorrido.eleccion.dia}
                        paraLector={
                            {
                                hora: 'la hora',
                                horas: 'otra hora',
                                datos: 'tus datos',
                            }[paso]
                        }
                    >
                        {paso === 'datos' && `${eleccion.hora}, `}
                        {servicio}
                    </FechaGrande>
                )
            }
        >
            <Error>{avisoPaso}</Error>
            <div key={paso} className="paso-entra flex flex-1 flex-col">
                {paso === 'dia' && (
                    <>
                        {servicios && (
                            <Servicios
                                servicios={servicios}
                                elegido={eleccion.servicio}
                                ir={ir}
                            />
                        )}
                        <Calendario
                            calendario={recorrido.calendario}
                            servicio={eleccion.servicio}
                            ir={ir}
                        />
                    </>
                )}
                {paso === 'hora' && <PasoHora recorrido={recorrido} ir={ir} />}
                {paso === 'horas' && (
                    <PasoHoras recorrido={recorrido} ir={ir} />
                )}
                {paso === 'datos' && children}
            </div>
        </Marco>
    );
}
