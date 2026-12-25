import type { EtapaOficial } from '../planificacion-poa/enumeraciones';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosRetornoFallo {
  codigoRetorno: string;
  etapaOrigenRechazo: EtapaOficial;
  motivoRechazo: string;
  fechaHoraRetorno: Date;
}

/** Retroceso a Desarrollo desde Certificación o pruebas. */
export class RetornoFallo {
  constructor(private readonly datos: DatosRetornoFallo) {}

  get codigoRetorno(): string {
    return this.datos.codigoRetorno;
  }

  get etapaOrigenRechazo(): EtapaOficial {
    return this.datos.etapaOrigenRechazo;
  }

  get motivoRechazo(): string {
    return this.datos.motivoRechazo;
  }

  get fechaHoraRetorno(): Date {
    return this.datos.fechaHoraRetorno;
  }

  get penalizacionCalidad(): number {
    return -10;
  }

  registrarRetornoADesarrollo(): number {
    throw new ErrorOperacionNoImplementada('RetornoFallo', 'registrarRetornoADesarrollo');
  }

  aplicarDescuentoDiezPuntos(): number {
    throw new ErrorOperacionNoImplementada('RetornoFallo', 'aplicarDescuentoDiezPuntos');
  }
}
