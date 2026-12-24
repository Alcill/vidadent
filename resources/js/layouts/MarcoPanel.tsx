import type { ReactNode } from 'react';
import Menu from '@/components/Menu';
import Marco from '@/layouts/Marco';
import { cn } from '@/lib/utils';
import { inicio } from '@/routes';

type Props = {
    lado: ReactNode;
    accionEnPanel?: boolean;
    className?: string;
    children: ReactNode;
};

export default function MarcoPanel({
    lado,
    accionEnPanel,
    className,
    children,
}: Props) {
    return (
        <Marco
            inicio={inicio.url()}
            lado={lado}
            className={cn('con-barra', className)}
            barra={<Menu accionEnPanel={accionEnPanel} />}
        >
            {children}
        </Marco>
    );
}
