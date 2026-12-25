<?php

namespace App\Enums;

enum TipoEvento: string
{
    case IngresoCorrecto = 'ingreso_correcto';
    case IngresoFallido = 'ingreso_fallido';
    case LimiteAlcanzado = 'limite_alcanzado';
    case LimiteReservas = 'limite_reservas';
    case ContrasenaCambiada = 'contrasena_cambiada';
    case ContrasenaRestablecida = 'contrasena_restablecida';
    case CambioCorreoPedido = 'cambio_correo_pedido';
    case CambioCorreoConfirmado = 'cambio_correo_confirmado';
    case CorreoAvisosPedido = 'correo_avisos_pedido';
    case CorreoAvisosConfirmado = 'correo_avisos_confirmado';
    case DobleFactorActivado = 'doble_factor_activado';
    case DobleFactorDesactivado = 'doble_factor_desactivado';
    case GoogleUnido = 'google_unido';
    case CuentaSuspendida = 'cuenta_suspendida';
    case PersonalCreado = 'personal_creado';
}
