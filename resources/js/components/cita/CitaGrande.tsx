import { diaLargo, mayuscula } from '@/lib/citas';
import type { Cita } from '@/lib/citas';

export default function CitaGrande({ cita }: { cita: Cita }) {
    return (
        <>
            <p className="text-[1.625rem] leading-tight font-medium tracking-[-0.02em] lg:text-[min(2.75rem,3vw)]">
                {mayuscula(diaLargo(cita.dia))}
            </p>
            <p className="cifra hora-gigante">{cita.hora}</p>
            <p className="mb-6 text-2xl leading-tight break-words lg:text-[min(2.125rem,2.4vw)]">
                {cita.paciente}, {cita.servicio}
            </p>
        </>
    );
}
