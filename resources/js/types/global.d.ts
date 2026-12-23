export type Usuario = {
    nombre: string;
    rol: 'paciente' | 'odontologo' | 'administrador';
};

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            usuario?: Usuario | null;
            aviso?: string | null;
            error?: string | null;
        };
    }
}
