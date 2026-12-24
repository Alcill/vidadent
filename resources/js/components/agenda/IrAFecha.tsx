import { Link, router } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { sumarDias } from '@/lib/agenda';

type Props = {
    fecha: string;
    salto: 1 | 7;
    url: (dia: string) => string;
};

export default function IrAFecha({ fecha, salto, url }: Props) {
    const que = salto === 1 ? 'Día' : 'Semana';

    return (
        <div className="flex gap-2">
            <Link
                href={url(sumarDias(fecha, -salto))}
                aria-label={`${que} anterior`}
                className="redondo"
            >
                <ChevronLeft className="size-6" aria-hidden />
            </Link>
            <Link
                href={url(sumarDias(fecha, salto))}
                aria-label={`${que} siguiente`}
                className="redondo"
            >
                <ChevronRight className="size-6" aria-hidden />
            </Link>
            <label className="redondo relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-blanco">
                <CalendarDays className="size-5.5" aria-hidden />
                <span className="sr-only">Ir a una fecha</span>
                <input
                    key={fecha}
                    type="date"
                    defaultValue={fecha}
                    min="2020-01-01"
                    max="2099-12-31"
                    onClick={({ currentTarget }) => currentTarget.showPicker()}
                    onChange={({ target }) => {
                        if (
                            target.value.startsWith('20') &&
                            target.validity.valid
                        ) {
                            router.visit(url(target.value));
                        }
                    }}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
            </label>
        </div>
    );
}
