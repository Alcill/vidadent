import { usePage } from '@inertiajs/react';

export default function Avisos() {
    const { aviso, error } = usePage().props;

    return (
        <>
            {error && (
                <p
                    role="alert"
                    className="mb-6 rounded-control border border-error bg-error-fondo px-4 py-3 font-medium text-error"
                >
                    {error}
                </p>
            )}
            {aviso && (
                <p
                    role="status"
                    className="mb-6 rounded-control border border-borde bg-blanco px-4 py-3 font-medium text-tinta"
                >
                    {aviso}
                </p>
            )}
        </>
    );
}
