import { usePage } from '@inertiajs/react';

export function Error({ children }: { children?: string | null }) {
    return children ? (
        <p
            role="alert"
            className="mb-4 rounded-2xl bg-[rgb(190_60_50/0.38)] px-5 py-3.5 text-lg font-medium text-blanco lg:text-xl"
        >
            {children}
        </p>
    ) : null;
}

export default function Avisos() {
    const { aviso, error } = usePage().props;

    return (
        <>
            <Error>{error}</Error>
            {aviso && (
                <p
                    key={aviso}
                    role="status"
                    className="tostada rounded-2xl bg-blanco px-6 py-3.5 text-lg font-semibold text-tinta shadow-2xl"
                >
                    {aviso}
                </p>
            )}
        </>
    );
}
