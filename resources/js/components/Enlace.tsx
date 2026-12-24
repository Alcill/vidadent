import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export default function Enlace({
    className,
    ...props
}: ComponentProps<typeof Link>) {
    return <Link className={cn('enlace', className)} {...props} />;
}
