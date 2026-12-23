import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const clasesEnlace =
    'rounded-sm font-semibold text-accion underline decoration-1 underline-offset-4 hover:decoration-2';

export default function Enlace({
    className,
    ...props
}: ComponentProps<typeof Link>) {
    return <Link className={cn(clasesEnlace, className)} {...props} />;
}
