import type { ReactNode } from 'react';
import Menu from '@/components/Menu';
import Marco from '@/layouts/Marco';
import { cn } from '@/lib/utils';
import { inicio } from '@/routes';

type Props = { lado: ReactNode; className?: string; children: ReactNode };

export default function MarcoPanel({ lado, className, children }: Props) {
    return (
        <Marco
            inicio={inicio.url()}
            lado={lado}
            className={cn('con-barra', className)}
            barra={<Menu />}
        >
            {children}
        </Marco>
    );
}
