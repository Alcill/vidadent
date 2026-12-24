import { BotonEnlace } from '@/components/Boton';
import Titulo from '@/components/Titulo';
import Marco from '@/layouts/Marco';
import { inicio } from '@/routes';

const textos: Record<number, [string, string?]> = {
    403: [
        'Aquí no puedes entrar',
        'El enlace es de otra cuenta o ya no sirve.',
    ],
    404: ['Esa página no existe'],
    429: ['Demasiados intentos', 'Espera un minuto y prueba otra vez.'],
    500: ['Algo falló', 'Prueba otra vez en unos minutos.'],
    503: ['En mantenimiento', 'Vuelve en unos minutos.'],
};

export default function PaginaError({ estado }: { estado: number }) {
    const [titulo, texto] = textos[estado] ?? textos[500];

    return (
        <Marco lado={<Titulo>{titulo}</Titulo>}>
            <p className="cifra hora-gigante" aria-hidden>
                {estado}
            </p>
            {texto && <p className="mb-6 text-2xl lg:text-3xl">{texto}</p>}
            <BotonEnlace href={inicio()} tamano="alto">
                Ir al inicio
            </BotonEnlace>
        </Marco>
    );
}
