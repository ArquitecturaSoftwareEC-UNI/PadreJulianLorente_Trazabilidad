// Salida hacia los canales corporativos (secuencia «cu02»). La implementación real es de «031».
export interface ResultadoTransmision {
  entregada: boolean;
  motivo?: 'Rechazada' | 'Indisponible' | 'SinCifradoMinimo';
}

/** Nunca rechaza. Sin el cifrado mínimo garantizado responde «entregada: false» (RNF-015). */
export interface IPasarelaNotificaciones {
  transmitirNotificacionMensajeria(
    destinatarios: string[],
    mensajeEjecutivoClaro: string,
    cifrado: 'TLS >= 1.2',
  ): Promise<ResultadoTransmision>;
  transmitirNotificacionCorreo(
    destinatarios: string[],
    mensajeEjecutivoClaro: string,
    cifrado: 'TLS >= 1.2',
  ): Promise<ResultadoTransmision>;
}
export const IPasarelaNotificaciones = Symbol('IPasarelaNotificaciones');
