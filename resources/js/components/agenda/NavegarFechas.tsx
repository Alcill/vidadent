import { Link, router } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { diaCorto, sumarDias } from '@/lib/agenda';
import { mayuscula } from '@/lib/citas';
import { cn } from '@/lib/utils';
import { agenda } from '@/routes';
import { semana } from '@/routes/agenda';

type Props = {
    vista: 'dia' | 'semana';
    fecha: string;
    hoy: string;
    titulo: string;
    accion?: ReactNode;
};

const enlace =
    'inline-flex min-h-11 items-center rounded-control px-2 font-medium whitespace-nowrap tabular-nums hover:bg-blanco active:bg-blanco';

export default function NavegarFechas({
    vista,
    fecha,
    hoy,
    titulo,
    accion,
}: Props) {
    const salto = vista === 'dia' ? 1 : 7;
    const url = (dia: string, en = vista) =>
        (en === 'dia' ? agenda : semana).url({ query: { dia } });
    const vecino = (dia: string) =>
        vista === 'dia'
            ? mayuscula(diaCorto(dia))
            : dia < fecha
              ? 'Semana anterior'
              : 'Semana siguiente';

    return (
        <div className="-mx-4 bg-fondo px-4 pb-3 sm:-mx-8 sm:px-8 lg:sticky lg:top-0 lg:z-10 lg:pt-8 xl:-mx-12 xl:px-12">
            <div className="flex items-end justify-between gap-6">
                <h1 className="font-titular text-[2rem] leading-none tracking-[-0.03em] sm:text-5xl">
                    <span className="sr-only">Agenda, </span>
                    {titulo}
                </h1>
                {accion}
            </div>
            <div className="-mx-2 mt-3 flex items-center sm:mt-4 sm:gap-x-2">
                {[sumarDias(fecha, -salto), sumarDias(fecha, salto)].map(
                    (dia) => (
                        <Link
                            key={dia}
                            href={url(dia)}
                            preserveState
                            className={enlace}
                        >
                            {dia < fecha && (
                                <ChevronLeft
                                    className="-ml-1 size-5"
                                    aria-hidden
                                />
                            )}
                            <span
                                className={
                                    vista === 'semana'
                                        ? 'max-sm:sr-only'
                                        : 'max-[24.25rem]:sr-only'
                                }
                            >
                                {vecino(dia)}
                            </span>
                            {dia > fecha && (
                                <ChevronRight
                                    className="-mr-1 size-5"
                                    aria-hidden
                                />
                            )}
                        </Link>
                    ),
                )}
                {fecha !== hoy && (
                    <Link
                        href={url(hoy)}
                        preserveState
                        className={cn(enlace, 'font-semibold')}
                    >
                        Hoy
                    </Link>
                )}
                <label className="relative grid size-11 shrink-0 place-items-center rounded-control has-focus-visible:outline-3 has-focus-visible:outline-accion sm:block sm:size-auto sm:has-focus-visible:outline-none">
                    <CalendarDays className="size-5 sm:hidden" aria-hidden />
                    <span className="sr-only">Ir a una fecha</span>
                    <input
                        key={fecha}
                        type="date"
                        defaultValue={fecha}
                        min="2020-01-01"
                        max="2099-12-31"
                        onChange={({ target }) => {
                            if (
                                target.value.startsWith('20') &&
                                target.validity.valid
                            ) {
                                router.visit(url(target.value), {
                                    preserveState: true,
                                });
                            }
                        }}
                        className="absolute inset-0 min-h-11 w-full rounded-control border border-borde bg-blanco px-3 tabular-nums opacity-0 sm:static sm:w-auto sm:opacity-100"
                    />
                </label>
                <div className="ml-auto flex" role="group" aria-label="Vista">
                    {(['dia', 'semana'] as const).map((otra) => (
                        <Link
                            key={otra}
                            href={url(fecha, otra)}
                            aria-current={otra === vista ? 'true' : undefined}
                            className={cn(
                                enlace,
                                'underline-offset-8 aria-[current]:font-semibold aria-[current]:underline aria-[current]:decoration-2',
                            )}
                        >
                            {otra === 'dia' ? 'Día' : 'Semana'}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
