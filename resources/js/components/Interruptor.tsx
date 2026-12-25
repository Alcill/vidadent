type Props = {
    etiqueta: string;
    activo: boolean;
    onChange: (activo: boolean) => void;
};

export default function Interruptor({ etiqueta, activo, onChange }: Props) {
    return (
        <button
            type="button"
            role="switch"
            aria-label={etiqueta}
            aria-checked={activo}
            onClick={() => onChange(!activo)}
            className="interruptor"
        >
            <span className="interruptor-bola" />
        </button>
    );
}
