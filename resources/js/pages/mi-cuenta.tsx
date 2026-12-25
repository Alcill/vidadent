import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { BotonEnlace } from '@/components/Boton';
import Campo from '@/components/Campo';
import CampoClave from '@/components/CampoClave';
import { Fila, FilaQueCambia, Pendiente } from '@/components/cuenta/Fila';
import Interruptor from '@/components/Interruptor';
import MarcoAjustes from '@/layouts/MarcoAjustes';
import { telefonoLegible } from '@/lib/citas';
import { dobleFactor, logout } from '@/routes';
import { contrasena, enlace, guardar } from '@/routes/mi-cuenta';
import {
    cancelar as cancelarAvisos,
    correo as correoDeAvisos,
    reservas,
} from '@/routes/mi-cuenta/avisos';
import { cancelar } from '@/routes/mi-cuenta/correo';

type Avisos = { correo: string; pendiente: string | null; reservas: boolean };

type Props = {
    cuenta: {
        nombre: string;
        email: string;
        correoPendiente: string | null;
        telefono: string | null;
        aceptaMensajes: boolean;
    };
    avisos: Avisos | null;
    tieneClave: boolean;
    dobleFactor: boolean;
    minimoClave: number;
};

type Cual = 'nombre' | 'correo' | 'celular' | 'clave' | 'avisos';

const PUNTOS = '•'.repeat(12);

export default function MiCuenta({
    cuenta,
    avisos,
    tieneClave,
    dobleFactor: activo,
    minimoClave,
}: Props) {
    const { usuario } = usePage().props;
    const esPaciente = usuario?.rol === 'paciente';
    const [abierta, setAbierta] = useState<Cual | null>(null);

    const fila = (cual: Cual) => ({
        abierta: abierta === cual,
        onAbrir: () => setAbierta(cual),
        onCerrar: () => setAbierta(null),
    });
    const datos = {
        nombre: cuenta.nombre,
        email: cuenta.email,
        telefono: cuenta.telefono,
        acepta_mensajes: cuenta.aceptaMensajes,
    };
    const conLoDemas = {
        ...guardar.form(),
        transform: (nuevos: object) => ({ ...datos, ...nuevos }),
    };

    const prenderMensajes = (aceptaMensajes: boolean) =>
        router
            .optimistic<Props>((props) => ({
                cuenta: { ...props.cuenta, aceptaMensajes },
            }))
            .visit(guardar(), {
                data: { ...datos, acepta_mensajes: aceptaMensajes },
                preserveScroll: true,
                preserveState: true,
            });

    const prenderAvisos = (prendido: boolean) =>
        router
            .optimistic<Props>((props) => ({
                avisos: props.avisos && { ...props.avisos, reservas: prendido },
            }))
            .patch(
                reservas.url(),
                { reservas: prendido },
                { preserveScroll: true, preserveState: true },
            );

    return (
        <MarcoAjustes titulo="Mi cuenta" className="cuenta">
            <ul className="renglones">
                <FilaQueCambia
                    {...fila('nombre')}
                    etiqueta="Nombre"
                    valor={cuenta.nombre}
                    formulario={conLoDemas}
                >
                    {({ errors }) => (
                        <Campo
                            nombre="nombre"
                            aria-label="Nombre"
                            autoComplete="name"
                            defaultValue={cuenta.nombre}
                            autoFocus
                            required
                            error={errors.nombre}
                        />
                    )}
                </FilaQueCambia>
                {tieneClave ? (
                    <FilaQueCambia
                        {...fila('correo')}
                        etiqueta="Correo"
                        valor={cuenta.email}
                        nota={
                            cuenta.correoPendiente && (
                                <Pendiente
                                    correo={cuenta.correoPendiente}
                                    formulario={cancelar.form()}
                                />
                            )
                        }
                        formulario={conLoDemas}
                    >
                        {({ errors }) => (
                            <>
                                <Campo
                                    nombre="email"
                                    etiqueta="Correo nuevo"
                                    type="email"
                                    autoComplete="email"
                                    defaultValue={cuenta.email}
                                    autoFocus
                                    required
                                    ayuda="Cambia cuando abras el enlace que te enviaremos."
                                    error={errors.email}
                                />
                                <CampoClave
                                    nombre="clave_actual"
                                    etiqueta="Contraseña actual"
                                    autoComplete="current-password"
                                    required
                                    error={errors.clave_actual}
                                />
                            </>
                        )}
                    </FilaQueCambia>
                ) : (
                    <Fila
                        etiqueta="Correo"
                        valor={cuenta.email}
                        nota={
                            <p className="text-suave">
                                Para cambiarlo, primero crea una contraseña.
                            </p>
                        }
                    />
                )}
                {esPaciente && (
                    <>
                        <FilaQueCambia
                            {...fila('celular')}
                            etiqueta="Celular"
                            valor={telefonoLegible(cuenta.telefono ?? '')}
                            formulario={conLoDemas}
                        >
                            {({ errors }) => (
                                <Campo
                                    nombre="telefono"
                                    aria-label="Celular"
                                    type="tel"
                                    autoComplete="tel"
                                    defaultValue={cuenta.telefono ?? ''}
                                    autoFocus
                                    required
                                    error={errors.telefono}
                                />
                            )}
                        </FilaQueCambia>
                        <Fila
                            etiqueta="Mensajes"
                            valor="Acepto que el consultorio me escriba sobre mis citas."
                            accion={
                                <Interruptor
                                    etiqueta="Acepto que el consultorio me escriba sobre mis citas."
                                    activo={cuenta.aceptaMensajes}
                                    onChange={prenderMensajes}
                                />
                            }
                        />
                    </>
                )}
                {tieneClave ? (
                    <FilaQueCambia
                        {...fila('clave')}
                        etiqueta="Contraseña"
                        valor={
                            <span aria-label="Oculta" role="img">
                                {PUNTOS}
                            </span>
                        }
                        formulario={{
                            ...contrasena.form(),
                            resetOnError: true,
                        }}
                    >
                        {({ errors }) => (
                            <>
                                <CampoClave
                                    nombre="current_password"
                                    etiqueta="Contraseña actual"
                                    autoComplete="current-password"
                                    autoFocus
                                    required
                                    error={errors.current_password}
                                />
                                <CampoClave
                                    nombre="password"
                                    etiqueta="Contraseña nueva"
                                    autoComplete="new-password"
                                    required
                                    ayuda={`Al menos ${minimoClave} caracteres.`}
                                    error={errors.password}
                                />
                                <CampoClave
                                    nombre="password_confirmation"
                                    etiqueta="Repite la contraseña nueva"
                                    autoComplete="new-password"
                                    required
                                    error={errors.password_confirmation}
                                />
                            </>
                        )}
                    </FilaQueCambia>
                ) : (
                    <FilaQueCambia
                        {...fila('clave')}
                        etiqueta="Contraseña"
                        valor="Sin contraseña"
                        boton="Crear"
                        guardar="Enviar enlace"
                        formulario={enlace.form()}
                    >
                        <p>
                            Te enviamos un enlace para crearla y se cierra esta
                            sesión.
                        </p>
                    </FilaQueCambia>
                )}
                {tieneClave && (
                    <Fila
                        etiqueta="Verificación en dos pasos"
                        valor={activo ? 'Prendida' : 'Apagada'}
                        accion={
                            <BotonEnlace
                                href={dobleFactor()}
                                variante="velo"
                                className="boton-corto"
                                aria-label={`${activo ? 'Cambiar' : 'Activar'}, verificación en dos pasos`}
                            >
                                {activo ? 'Cambiar' : 'Activar'}
                            </BotonEnlace>
                        }
                    />
                )}
                {avisos && (
                    <>
                        <FilaQueCambia
                            {...fila('avisos')}
                            etiqueta="Avisos por correo"
                            valor={avisos.correo}
                            nota={
                                avisos.pendiente && (
                                    <Pendiente
                                        correo={avisos.pendiente}
                                        formulario={cancelarAvisos.form()}
                                    />
                                )
                            }
                            formulario={correoDeAvisos.form()}
                        >
                            {({ errors }) => (
                                <>
                                    <Campo
                                        nombre="correo_avisos"
                                        etiqueta="Llegan a"
                                        type="email"
                                        autoComplete="email"
                                        defaultValue={avisos.correo}
                                        autoFocus
                                        required
                                        error={errors.correo_avisos}
                                    />
                                    <CampoClave
                                        nombre="clave_avisos"
                                        etiqueta="Contraseña actual"
                                        autoComplete="current-password"
                                        required
                                        error={errors.clave_avisos}
                                    />
                                </>
                            )}
                        </FilaQueCambia>
                        <Fila
                            etiqueta="Aviso de cada reserva"
                            valor={avisos.reservas ? 'Prendido' : 'Apagado'}
                            accion={
                                <Interruptor
                                    etiqueta="Aviso de cada reserva"
                                    activo={avisos.reservas}
                                    onChange={prenderAvisos}
                                />
                            }
                        />
                    </>
                )}
                <li className="renglon-cuenta">
                    <Link
                        href={logout()}
                        as="button"
                        className="enlace justify-self-start"
                    >
                        Salir
                    </Link>
                </li>
            </ul>
        </MarcoAjustes>
    );
}
