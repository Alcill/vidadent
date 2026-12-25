import SemanaHorario from '@/components/SemanaHorario';
import MarcoAjustes from '@/layouts/MarcoAjustes';
import type { TramoGuardado } from '@/lib/horario';

export default function Horarios({ tramos }: { tramos: TramoGuardado[] }) {
    return (
        <MarcoAjustes titulo="Horarios">
            <SemanaHorario tramos={tramos} />
        </MarcoAjustes>
    );
}
