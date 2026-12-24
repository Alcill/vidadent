import { Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import { hora } from '@/lib/agenda';
import { agendar } from '@/routes/agenda';

type Props = { dia: string; horas: number[]; citas: number };

const COLUMNAS = 5;

export default function HorasLibres({ dia, horas, citas }: Props) {
    return (
        <ul
            aria-label="Horas libres"
            className="horas-libres"
            style={
                {
                    '--citas': citas,
                    '--renglones': Math.ceil(horas.length / COLUMNAS),
                } as CSSProperties
            }
        >
            {horas.map((minuto) => (
                <li key={minuto} className="grid">
                    <Link
                        href={agendar({
                            query: { dia, hora: hora(minuto) },
                        })}
                        aria-label={`Agendar a las ${hora(minuto)}`}
                        className="boton rounded-2xl bg-transparent px-2 text-xl font-medium tabular-nums shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.35)] hover:bg-velo lg:text-2xl"
                    >
                        {hora(minuto)}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
