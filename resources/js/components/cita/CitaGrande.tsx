import { mayuscula, partesDelDia } from '@/lib/citas';
import type { Cita } from '@/lib/citas';
import { duracion } from '@/lib/horas';

export default function CitaGrande({ cita }: { cita: Cita }) {
    const { numero, semana, mes } = partesDelDia(cita.dia);

    return (
        <div>
            <p className="font-titular text-4xl leading-none tracking-[-0.02em] break-words sm:text-5xl">
                {cita.servicio}
            </p>
            <p className="mt-7 flex items-end gap-4 sm:gap-6">
                <span className="font-titular text-[clamp(7rem,17vw,13rem)] leading-[0.76] tracking-[-0.04em] tabular-nums">
                    {numero}
                </span>
                <span className="text-xl leading-tight font-medium sm:text-2xl">
                    {mayuscula(semana)}
                    <br />
                    {mes}
                    <span className="mt-1 block font-titular text-[clamp(2.75rem,6vw,4.5rem)] leading-none tracking-[-0.03em] tabular-nums">
                        {cita.hora}
                    </span>
                </span>
            </p>
            <p className="mt-7 text-lg break-words">
                {duracion(cita.duracion)}, a nombre de {cita.paciente}
            </p>
        </div>
    );
}
