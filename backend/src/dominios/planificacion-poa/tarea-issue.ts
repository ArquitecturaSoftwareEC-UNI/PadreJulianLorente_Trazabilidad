import type { EtapaOficial, NivelComplejidad } from './enumeraciones';
import type { EvidenciaCodigo, IncidenteReferenciado } from './asociaciones';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosTareaIssue {
  codigoIssue: string;
  complejidad?: NivelComplejidad;
  etapaActual: EtapaOficial;
  porcentajeReportado: number;
  // Línea base y asunto (D-09). El origen puede no traerlos: ausentes se quedan ausentes.
  asunto?: string;
  horasEstimadas?: number;
  fechaInicio?: Date;
  fechaFin?: Date;
  /** «#ID» de las tareas de las que depende. */
  predecesoras?: string[];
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

  get complejidad(): NivelComplejidad | undefined {
    return this.datos.complejidad;
  }

  get etapaActual(): EtapaOficial {
    return this.datos.etapaActual;
  }

  get porcentajeReportado(): number {
    return this.datos.porcentajeReportado;
  }

  get asunto(): string | undefined {
    return this.datos.asunto;
  }

  get horasEstimadas(): number | undefined {
    return this.datos.horasEstimadas;
  }

  get fechaInicio(): Date | undefined {
    return this.datos.fechaInicio;
  }

  get fechaFin(): Date | undefined {
    return this.datos.fechaFin;
  }

  get predecesoras(): string[] {
    return this.datos.predecesoras ?? [];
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
