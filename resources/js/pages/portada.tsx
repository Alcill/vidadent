import { Head, usePage } from '@inertiajs/react';
import { BotonEnlace } from '@/components/Boton';
import { inicio, login, registro } from '@/routes';

export default function Portada() {
    const { usuario } = usePage().props;

    return (
        <main className="grid min-h-dvh content-center gap-8 px-5 sm:px-10">
            <Head />
            <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">
                Vidadent
            </h1>
            <div className="flex flex-wrap gap-3">
                {usuario ? (
                    <BotonEnlace href={inicio()}>Ir a mi cuenta</BotonEnlace>
                ) : (
                    <>
                        <BotonEnlace href={login()}>Ingresar</BotonEnlace>
                        <BotonEnlace href={registro()} variante="secundario">
                            Registrarme
                        </BotonEnlace>
                    </>
                )}
            </div>
        </main>
    );
}
