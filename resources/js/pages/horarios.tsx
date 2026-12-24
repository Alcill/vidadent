import type { Tramo } from '@/components/SemanaHorario';
import SemanaHorario from '@/components/SemanaHorario';
import MarcoAjustes from '@/layouts/MarcoAjustes';

export default function Horarios({ tramos }: { tramos: Tramo[] }) {
    return (
        <MarcoAjustes titulo="Horarios">
            <SemanaHorario tramos={tramos} />
        </MarcoAjustes>
    );
}
