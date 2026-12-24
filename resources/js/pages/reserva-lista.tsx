import { BotonWhatsapp } from '@/components/Boton';
import CitaGrande from '@/components/cita/CitaGrande';
import Titulo from '@/components/Titulo';
import Marco from '@/layouts/Marco';
import type { Cita } from '@/lib/citas';
import { useFocoDelPaso } from '@/lib/recorrido';

type Props = { cita: Cita; enlace: string; whatsapp: string };

export default function ReservaLista({ cita, enlace, whatsapp }: Props) {
    const titulo = useFocoDelPaso<HTMLHeadingElement>('lista');

    return (
        <Marco lado={<Titulo ref={titulo}>Cita agendada</Titulo>}>
            <div className="paso-entra flex flex-1 flex-col">
                <CitaGrande cita={cita} />
                <BotonWhatsapp href={whatsapp} variante="blanco" tamano="alto">
                    Enviar a mi WhatsApp
                </BotonWhatsapp>
                <a href={enlace} className="enlace mt-2 self-center">
                    Ver mi cita
                </a>
            </div>
        </Marco>
    );
}
