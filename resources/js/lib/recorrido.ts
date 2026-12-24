import { useEffect, useRef } from 'react';

export type Eleccion = {
    servicio: number | null;
    dia: string | null;
    hora: string | null;
};

export type DiaCalendario = {
    fecha: string;
    estado: 'libre' | 'pocas' | 'lleno' | 'cerrado' | 'fuera';
};

export type EnElDia = {
    paso: 'dia';
    eleccion: Eleccion;
    calendario: {
        dias: DiaCalendario[];
        anterior: number | null;
        siguiente: number | null;
    };
    pronto: { dia: string; hora: string } | null;
    avisoPaso?: string | null;
};

export type EnLaHora = {
    paso: 'hora' | 'horas' | 'datos';
    eleccion: { servicio: number | null; dia: string; hora: string };
    horas: string[];
    pagina: number;
    avisoPaso?: string | null;
};

export type Recorrido = EnElDia | EnLaHora;

export type Consulta = {
    servicio?: number | null;
    dia?: string | null;
    hora?: string | null;
    paso?: 'horas';
    pagina?: number | null;
};

/**
 * Arma la dirección de cada paso.
 */
export type Ir = (consulta: Consulta) => string;

export function limpiar(consulta: Consulta): Record<string, string | number> {
    return Object.fromEntries(
        Object.entries(consulta).filter(
            (par): par is [string, string | number] => Boolean(par[1]),
        ),
    );
}

let ultimo: string | null = null;

/**
 * El título recibe el foco.
 */
export function useFocoDelPaso<T extends HTMLElement>(paso: string) {
    const titulo = useRef<T>(null);

    useEffect(() => {
        if (
            ultimo !== null &&
            ultimo !== paso &&
            !(document.activeElement instanceof HTMLInputElement)
        ) {
            titulo.current?.focus({ preventScroll: true });
        }

        ultimo = paso;
    }, [paso]);

    return titulo;
}
