type Props = {
    nombre: string;
    etiqueta: string;
    activo: boolean;
    disabled?: boolean;
    onChange: (activo: boolean) => void;
};

export default function Interruptor({
    nombre,
    etiqueta,
    activo,
    disabled,
    onChange,
}: Props) {
    return (
        <button
            id={nombre}
            type="button"
            role="switch"
            aria-checked={activo}
            aria-busy={disabled}
            onClick={() => !disabled && onChange(!activo)}
            className="interruptor"
        >
            <span>{etiqueta}</span>
            <span className="interruptor-riel" aria-hidden>
                <span className="interruptor-bola" />
            </span>
        </button>
    );
}
