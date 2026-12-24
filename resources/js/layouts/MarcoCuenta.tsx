import type { ReactNode } from 'react';
import Titulo from '@/components/Titulo';
import Marco from '@/layouts/Marco';

type Props = { titulo: string; pie?: ReactNode; children: ReactNode };

export default function MarcoCuenta({ titulo, pie, children }: Props) {
    return (
        <Marco
            lado={
                <>
                    <Titulo>{titulo}</Titulo>
                    {pie && (
                        <div className="hidden flex-col items-start lg:mt-auto lg:flex">
                            {pie}
                        </div>
                    )}
                </>
            }
        >
            {children}
            {pie && (
                <div className="mt-4 flex flex-col items-start lg:hidden">
                    {pie}
                </div>
            )}
        </Marco>
    );
}
