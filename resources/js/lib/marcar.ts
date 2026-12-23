import { router } from '@inertiajs/react';
import type { CitaAbierta, CitaConDia, Dia, Lista } from '@/lib/agenda';
import { marcar } from '@/routes/agenda/citas';

type Props = {
    dia: Dia;
    proximas: CitaConDia[];
    sinMarcar: Lista;
    cita: CitaAbierta | null;
};

export function marcarCita(id: number, estado: 'atendida' | 'no_asistio') {
    router
        .optimistic<Props>(({ dia, proximas, sinMarcar, cita }) => ({
            dia: {
                ...dia,
                citas: dia.citas.map((c) =>
                    c.id === id ? { ...c, estado } : c,
                ),
            },
            proximas: proximas.filter((c) => c.id !== id),
            sinMarcar: sinMarcar.citas.some((c) => c.id === id)
                ? {
                      total: sinMarcar.total - 1,
                      citas: sinMarcar.citas.filter((c) => c.id !== id),
                  }
                : sinMarcar,
            cita: cita?.id === id ? { ...cita, estado } : cita,
        }))
        .post(
            marcar.url(id),
            { estado },
            { preserveScroll: true, preserveState: true },
        );
}
