import type { Desarrollador } from '../ejecucion-tecnica/desarrollador';
import type { DespachoNotificacion } from './despacho-notificacion';
import type { EstadoAlerta, MotivoAlerta } from './enumeraciones';
import type { HitoEtapa } from '../trazabilidad-metricas/hito-etapa';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

/** Quien gestiona una alerta; lo cumple «UsuarioGestion», que a su vez conoce sus alertas. */
export interface GestorDeAlerta {
  readonly usuarioInstitucional: string;
}

export interface DatosAlertaOperativa {
  codigoAlerta: string;
  motivo: MotivoAlerta;
  mensajeEjecutivoClaro: string;
  estado: EstadoAlerta;
  hito?: HitoEtapa;
  desarrollador?: Desarrollador;
  gestionadaPor?: GestorDeAlerta;
  despachos?: DespachoNotificacion[];
}

/** Aviso proactivo ante una desviación crítica. */
export class AlertaOperativa {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _suprimidaAntiSpam24h?: boolean;

  constructor(private readonly datos: DatosAlertaOperativa) {}

  get codigoAlerta(): string {
    return this.datos.codigoAlerta;
  }

  get motivo(): MotivoAlerta {
    return this.datos.motivo;
  }

  get mensajeEjecutivoClaro(): string {
    return this.datos.mensajeEjecutivoClaro;
  }

  get estado(): EstadoAlerta {
    return this.datos.estado;
  }

  get suprimidaAntiSpam24h(): boolean | undefined {
    return this._suprimidaAntiSpam24h;
  }

  get hito(): HitoEtapa | undefined {
    return this.datos.hito;
  }

  get desarrollador(): Desarrollador | undefined {
    return this.datos.desarrollador;
  }

  get gestionadaPor(): GestorDeAlerta | undefined {
    return this.datos.gestionadaPor;
  }

  get despachos(): DespachoNotificacion[] {
    return this.datos.despachos ?? [];
  }

  evaluarUmbralEn200ms(): boolean {
    throw new ErrorOperacionNoImplementada('AlertaOperativa', 'evaluarUmbralEn200ms');
  }

  verificarSupresion24Horas(): boolean {
    throw new ErrorOperacionNoImplementada('AlertaOperativa', 'verificarSupresion24Horas');
  }

  marcarEstadoGestion(): EstadoAlerta {
    throw new ErrorOperacionNoImplementada('AlertaOperativa', 'marcarEstadoGestion');
  }
}
