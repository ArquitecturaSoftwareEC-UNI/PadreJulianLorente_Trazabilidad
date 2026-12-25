import type { CanalNotificacion } from './enumeraciones';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosDespachoNotificacion {
  codigoDespacho: string;
  canal: CanalNotificacion;
  destinatarioInstitucional: string;
  resultadoEntrega?: string;
}

/** Registro de cada envío o supresión de una alerta. */
export class DespachoNotificacion {
  constructor(private readonly datos: DatosDespachoNotificacion) {}

  get codigoDespacho(): string {
    return this.datos.codigoDespacho;
  }

  get canal(): CanalNotificacion {
    return this.datos.canal;
  }

  get destinatarioInstitucional(): string {
    return this.datos.destinatarioInstitucional;
  }

  get cifradoTLSMinimo12(): boolean {
    return true;
  }

  get resultadoEntrega(): string | undefined {
    return this.datos.resultadoEntrega;
  }

  async despacharCanalMensajeria(): Promise<boolean> {
    throw new ErrorOperacionNoImplementada('DespachoNotificacion', 'despacharCanalMensajeria');
  }

  async escalarACorreoPorFallo(): Promise<boolean> {
    throw new ErrorOperacionNoImplementada('DespachoNotificacion', 'escalarACorreoPorFallo');
  }

  async registrarBitacora100PorCiento(): Promise<void> {
    throw new ErrorOperacionNoImplementada('DespachoNotificacion', 'registrarBitacora100PorCiento');
  }
}
