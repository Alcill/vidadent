import { cn } from '@/lib/utils';

export type Dia = { dia: string; tramos: { desde: string; hasta: string }[] };

const minutos = (hora: string): number => {
    const [horas, resto] = hora.split(':').map(Number);

    return horas * 60 + resto;
};

export default function Semana({ semana }: { semana: Dia[] }) {
    const tramos = semana.flatMap((dia) => dia.tramos);
    const abre = Math.min(...tramos.map((tramo) => minutos(tramo.desde)));
    const cierra = Math.max(...tramos.map((tramo) => minutos(tramo.hasta)));
    const lugar = (hora: string) =>
        ((minutos(hora) - abre) / (cierra - abre)) * 100;

    return (
        <ul>
            {semana.map(({ dia, tramos: delDia }) => (
                <li
                    key={dia}
                    className={cn(
                        'grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t border-tinta-media py-3.5 text-lg sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,17rem)] sm:py-4 sm:text-xl',
                        delDia.length === 0 && 'text-niebla',
                    )}
                >
                    <span className="font-semibold">{dia}</span>
                    <span aria-hidden className="relative hidden h-3 sm:block">
                        {delDia.map(({ desde, hasta }) => (
                            <span
                                key={desde}
                                className="absolute inset-y-0 rounded-[2px] bg-blanco"
                                style={{
                                    left: `${lugar(desde)}%`,
                                    width: `calc(${lugar(hasta) - lugar(desde)}% - 3px)`,
                                }}
                            />
                        ))}
                    </span>
                    <span className="text-right tabular-nums">
                        {delDia.length === 0
                            ? 'Cerrado'
                            : delDia.map(({ desde, hasta }) => (
                                  <span
                                      key={desde}
                                      className="block whitespace-nowrap sm:inline sm:not-first:ml-4"
                                  >
                                      {desde} a {hasta}
                                  </span>
                              ))}
                    </span>
                </li>
            ))}
        </ul>
    );
}
