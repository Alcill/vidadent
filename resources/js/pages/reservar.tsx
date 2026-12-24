import DatosDelPaciente from '@/components/agendar/DatosDelPaciente';
import Pasos from '@/components/agendar/Pasos';
import { BotonEnlace, BotonWhatsapp } from '@/components/Boton';
import Titulo from '@/components/Titulo';
import Marco from '@/layouts/Marco';
import type { Contacto, Servicio } from '@/lib/citas';
import type { Consulta, EnElDia, EnLaHora } from '@/lib/recorrido';
import { limpiar } from '@/lib/recorrido';
import { misCitas, reservar } from '@/routes';

type Comunes = {
    contacto: Contacto;
    servicios: Servicio[];
    persona: string | null;
    datos: { nombre: string; celular: string } | null;
};

type Props =
    | { paso: 'cerrado'; contacto: Contacto }
    | { paso: 'tope'; contacto: Contacto }
    | (EnElDia & Comunes)
    | (EnLaHora & Comunes);

const ir = (consulta: Consulta) => reservar.url({ query: limpiar(consulta) });

export default function Reservar(props: Props) {
    const { whatsapp } = props.contacto;

    if (props.paso === 'cerrado' || props.paso === 'tope') {
        const lleno = props.paso === 'tope';

        return (
            <Marco
                lado={
                    <Titulo>
                        {lleno ? 'Ya tienes 2 citas' : 'Agenda cerrada'}
                    </Titulo>
                }
            >
                <div className="grid flex-1 content-center gap-4">
                    <p className="mb-4 text-3xl font-medium tracking-[-0.02em] lg:text-5xl">
                        {lleno
                            ? 'Cancela una para agendar otra.'
                            : 'Por ahora no se puede agendar aquí.'}
                    </p>
                    {lleno && (
                        <BotonEnlace href={misCitas()} tamano="alto">
                            Mis citas
                        </BotonEnlace>
                    )}
                    {whatsapp && (
                        <BotonWhatsapp
                            href={whatsapp}
                            variante={lleno ? 'velo' : 'blanco'}
                            tamano="alto"
                        />
                    )}
                </div>
            </Marco>
        );
    }

    return (
        <Pasos
            recorrido={props}
            ir={ir}
            servicios={props.servicios}
            whatsapp={whatsapp}
        >
            {props.paso !== 'dia' && (
                <DatosDelPaciente
                    recorrido={props}
                    ir={ir}
                    persona={props.persona}
                    datos={props.datos}
                    whatsapp={whatsapp}
                />
            )}
        </Pasos>
    );
}
