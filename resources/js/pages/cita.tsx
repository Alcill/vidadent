import { BotonEnlace } from '@/components/Boton';
import Cancelar from '@/components/cita/Cancelar';
import CitaGrande from '@/components/cita/CitaGrande';
import Titulo from '@/components/Titulo';
import Marco from '@/layouts/Marco';
import type { Cita as DatosCita } from '@/lib/citas';
import { reservar } from '@/routes';

type Props = { cita: DatosCita; telefono: string | null; cancelar: string };

export default function Cita({ cita, telefono, cancelar }: Props) {
    return (
        <Marco
            lado={
                <Titulo>
                    {cita.estado === 'cancelada' ? 'Cita cancelada' : 'Tu cita'}
                </Titulo>
            }
        >
            <CitaGrande cita={cita} />
            {cita.estado === 'reservada' && !cita.yaPaso ? (
                <Cancelar cita={cita} url={cancelar} telefono={telefono} />
            ) : (
                <BotonEnlace href={reservar()} tamano="alto">
                    Agendar cita
                </BotonEnlace>
            )}
        </Marco>
    );
}
