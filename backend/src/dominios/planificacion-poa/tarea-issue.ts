import type { EtapaOficial, NivelComplejidad } from './enumeraciones';
import type { EvidenciaCodigo, IncidenteReferenciado } from './asociaciones';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosTareaIssue {
  codigoIssue: string;
  complejidad: NivelComplejidad;
  etapaActual: EtapaOficial;
  porcentajeReportado: number;
  evidencias?: EvidenciaCodigo[];
  incidentes?: IncidenteReferenciado[];
}

/** Nivel 3 (#ID): unidad de esfuerzo, etapa y evidencia de código. */
export class TareaIssue {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _avanceRealVerificado?: number;

  constructor(private readonly datos: DatosTareaIssue) {}

  get codigoIssue(): string {
    return this.datos.codigoIssue;
  }

  get complejidad(): NivelComplejidad {
    return this.datos.complejidad;
  }

  get etapaActual(): EtapaOficial {
    return this.datos.etapaActual;
  }

  get porcentajeReportado(): number {
    return this.datos.porcentajeReportado;
  }

  get avanceRealVerificado(): number | undefined {
    return this._avanceRealVerificado;
  }

  get evidencias(): EvidenciaCodigo[] {
    return this.datos.evidencias ?? [];
  }

  get incidentes(): IncidenteReferenciado[] {
    return this.datos.incidentes ?? [];
  }

  validarRespaldoEnCodigo(): number {
    throw new ErrorOperacionNoImplementada('TareaIssue', 'validarRespaldoEnCodigo');
  }

  cambiarEtapaOficial(): EtapaOficial {
    throw new ErrorOperacionNoImplementada('TareaIssue', 'cambiarEtapaOficial');
  }

  enlazarIncidenteGLPI(): boolean {
    throw new ErrorOperacionNoImplementada('TareaIssue', 'enlazarIncidenteGLPI');
  }
}
