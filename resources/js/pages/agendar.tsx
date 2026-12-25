import { useForm } from '@inertiajs/react';
import Anotar from '@/components/agenda/Anotar';
import type { DatosDeFicha } from '@/components/agenda/Anotar';
import Pasos from '@/components/agendar/Pasos';
import Servicios from '@/components/agendar/Servicios';
import { Error } from '@/components/Avisos';
import Boton, { BotonEnlace } from '@/components/Boton';
import Enlace from '@/components/Enlace';
import Menu from '@/components/Menu';
import Titulo from '@/components/Titulo';
import MarcoPanel from '@/layouts/MarcoPanel';
import type { Ficha } from '@/lib/agenda';
import type { Cita, Servicio } from '@/lib/citas';
import type { Consulta, EnElDia, EnLaHora } from '@/lib/recorrido';
import { limpiar } from '@/lib/recorrido';
import { inicio, servicios as verServicios } from '@/routes';
import { agendar } from '@/routes/agenda';
import { elegir, mover } from '@/routes/agenda/citas';

type Comunes = {
    servicios?: Servicio[];
    repetidas?: Ficha[] | null;
    cita?: Cita;
};

type Props =
    | ({ paso: 'cerrado' } & Comunes)
    | (EnElDia & Comunes)
    | (EnLaHora & Comunes);

function Mover({
    cita,
    eleccion,
}: {
    cita: Cita;
    eleccion: EnLaHora['eleccion'];
}) {
    const form = useForm({});
    const errores = form.errors as { hora?: string; dia?: string };

    return (
        <form
            className="flex flex-1 flex-col"
            onSubmit={(e) => {
                e.preventDefault();
                form.transform(() => ({
                    dia: eleccion.dia,
                    hora: eleccion.hora,
                }));
                form.put(mover.url(cita.id));
            }}
        >
            <Error>{errores.hora ?? errores.dia}</Error>
            <p className="cifra hora-gigante">{eleccion.hora}</p>
            <Boton tamano="alto" procesando={form.processing}>
                Mover
            </Boton>
        </form>
    );
}

export default function Agendar(props: Props) {
    const { servicios, cita } = props;
    const form = useForm<DatosDeFicha>({
        ficha: null,
        nueva: false,
        nombre: '',
        telefono: '',
    });

    if (props.paso === 'cerrado') {
        return (
            <MarcoPanel
                className="escritorio"
                lado={<Titulo>Sin servicios</Titulo>}
            >
                <div className="grid flex-1 content-center">
                    <BotonEnlace href={verServicios()} tamano="alto">
                        Activar un servicio
                    </BotonEnlace>
                </div>
            </MarcoPanel>
        );
    }

    const ir = (consulta: Consulta) => {
        const query = limpiar(consulta);

        return cita ? elegir.url(cita.id, { query }) : agendar.url({ query });
    };

    return (
        <Pasos
            recorrido={props}
            ir={ir}
            servicios={servicios}
            detalle={cita && `${cita.paciente}, ${cita.servicio}`}
            inicio={inicio.url()}
            barra={<Menu />}
        >
            {props.paso !== 'dia' && (
                <>
                    {servicios && (
                        <div className="mb-6">
                            <Servicios
                                servicios={servicios}
                                elegido={props.eleccion.servicio}
                                ir={ir}
                                conserva={{
                                    dia: props.eleccion.dia,
                                    hora: props.eleccion.hora,
                                }}
                            />
                        </div>
                    )}
                    {cita ? (
                        <Mover cita={cita} eleccion={props.eleccion} />
                    ) : (
                        <Anotar
                            form={form}
                            eleccion={props.eleccion}
                            repetidas={props.repetidas ?? []}
                        />
                    )}
                    <Enlace
                        href={ir({
                            servicio: props.eleccion.servicio,
                            dia: props.eleccion.dia,
                        })}
                        preserveState
                        className="mt-3 self-center"
                    >
                        Otra hora
                    </Enlace>
                </>
            )}
        </Pasos>
    );
}
