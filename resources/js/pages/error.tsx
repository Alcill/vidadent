import { BotonEnlace } from '@/components/Boton';
import Titulo from '@/components/Titulo';
import { inicio } from '@/routes';

const textos: Record<number, [string, string]> = {
    403: [
        'No puedes entrar aquí',
        'Es de otra cuenta, o el enlace ya no sirve.',
    ],
    404: ['No encontramos esa página', 'Revisa la dirección o vuelve atrás.'],
    429: ['Demasiados intentos', 'Espera un minuto y vuelve a intentarlo.'],
    500: ['Algo falló', 'Vuelve a intentarlo en unos minutos.'],
    503: ['Estamos en mantenimiento', 'Vuelve a entrar en unos minutos.'],
};

export default function PaginaError({ estado }: { estado: number }) {
    const [titulo, texto] = textos[estado] ?? textos[500];

    return (
        <main className="grid min-h-dvh content-center justify-items-start px-5 sm:px-10">
            <Titulo titulo={titulo}>{texto}</Titulo>
            <BotonEnlace href={inicio()} className="mt-8">
                Ir a mi inicio
            </BotonEnlace>
        </main>
    );
}
