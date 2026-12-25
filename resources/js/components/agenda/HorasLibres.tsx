import { Link } from '@inertiajs/react';
import { hora } from '@/lib/agenda';
import { agendar } from '@/routes/agenda';

type Props = { dia: string; horas: number[] };

export default function HorasLibres({ dia, horas }: Props) {
    return (
        <ul
            aria-label="Horas libres"
            className="grid grid-cols-3 gap-2 sm:grid-cols-5"
        >
            {horas.map((minuto) => (
                <li key={minuto} className="grid">
                    <Link
                        href={agendar({ query: { dia, hora: hora(minuto) } })}
                        aria-label={`Agendar a las ${hora(minuto)}`}
                        className="boton boton-velo rounded-2xl px-2 text-xl tabular-nums"
                    >
                        {hora(minuto)}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
