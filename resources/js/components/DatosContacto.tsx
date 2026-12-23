import type { Contacto } from '@/lib/citas';

const enlace =
    'inline-flex min-h-11 w-fit items-center underline decoration-1 underline-offset-4 hover:decoration-2';

export default function DatosContacto({ contacto }: { contacto: Contacto }) {
    const { direccion, telefono, whatsapp } = contacto;

    if (!direccion && !telefono && !whatsapp) {
        return null;
    }

    return (
        <address className="mb-4 grid text-lg not-italic">
            {direccion && <span>{direccion}</span>}
            {telefono && (
                <a
                    href={`tel:${telefono.replace(/[^+\d]/g, '')}`}
                    className={enlace}
                >
                    {telefono}
                </a>
            )}
            {whatsapp && (
                <a href={whatsapp} rel="noreferrer" className={enlace}>
                    Escribir por WhatsApp
                </a>
            )}
        </address>
    );
}
