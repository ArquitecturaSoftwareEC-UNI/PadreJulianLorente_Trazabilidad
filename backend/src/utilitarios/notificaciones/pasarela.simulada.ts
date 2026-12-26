// Sustituto de los canales para pruebas y desarrollo: no envía nada fuera.
import type { Canal } from '../contratos/comun';
import type { IPasarelaNotificaciones, ResultadoTransmision } from './pasarela.puerto';

type Motivo = NonNullable<ResultadoTransmision['motivo']>;

export interface Envio {
  canal: Canal;
  destinatarios: string[];
  mensaje: string;
  cifrado: 'TLS >= 1.2';
}

export class PasarelaSimulada implements IPasarelaNotificaciones {
  /** Solo lo que se entregó. */
  readonly enviados: Envio[] = [];
  private readonly fallas = new Map<Canal, Motivo>();

  fallar(canal: Canal, motivo: Motivo = 'Indisponible'): void {
    this.fallas.set(canal, motivo);
  }

  restablecer(): void {
    this.fallas.clear();
  }

  transmitirNotificacionMensajeria(destinatarios: string[], mensaje: string, cifrado: 'TLS >= 1.2') {
    return this.transmitir({ canal: 'CanalMensajeriaCorporativo', destinatarios, mensaje, cifrado });
  }

  transmitirNotificacionCorreo(destinatarios: string[], mensaje: string, cifrado: 'TLS >= 1.2') {
    return this.transmitir({ canal: 'ServicioCorreoCorporativo', destinatarios, mensaje, cifrado });
  }

  private transmitir(envio: Envio): Promise<ResultadoTransmision> {
    const motivo = this.fallas.get(envio.canal);
    if (motivo) return Promise.resolve({ entregada: false, motivo });
    this.enviados.push({ ...envio, destinatarios: [...envio.destinatarios] });
    return Promise.resolve({ entregada: true });
  }
}
