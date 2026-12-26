import type { EvidenciaCodigo } from '../planificacion-poa/asociaciones';
import type { ReporteCalidad } from './reporte-calidad';
import type { TareaIssue } from '../planificacion-poa/tarea-issue';
import type { TipoCommit } from './enumeraciones';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosActividadCodigo {
  ramaActiva: string;
  codigoMergeRequest?: string;
  tipoCommit?: TipoCommit;
  mrAprobado: boolean;
  pipelineCICDExitoso: boolean;
  // D-09.
  repositorio?: string;
  /** La solicitud de fusión sigue pendiente de revisión; cuenta como carga de QA (RF-003). */
  revisionPendiente?: boolean;
  tarea?: TareaIssue;
  reportesCalidad?: ReporteCalidad[];
}

/** Nivel 4: rama, solicitud de fusión, commits tipados y pipeline de GitLab. */
export class ActividadCodigo implements EvidenciaCodigo {
  constructor(private readonly datos: DatosActividadCodigo) {}

  get ramaActiva(): string {
    return this.datos.ramaActiva;
  }

  get codigoMergeRequest(): string | undefined {
    return this.datos.codigoMergeRequest;
  }

  get tipoCommit(): TipoCommit | undefined {
    return this.datos.tipoCommit;
  }

  get mrAprobado(): boolean {
    return this.datos.mrAprobado;
  }

  get pipelineCICDExitoso(): boolean {
    return this.datos.pipelineCICDExitoso;
  }

  get repositorio(): string | undefined {
    return this.datos.repositorio;
  }

  get revisionPendiente(): boolean | undefined {
    return this.datos.revisionPendiente;
  }

  get tarea(): TareaIssue | undefined {
    return this.datos.tarea;
  }

  get reportesCalidad(): ReporteCalidad[] {
    return this.datos.reportesCalidad ?? [];
  }

  verificarCommitsTipados25PorCiento(): boolean {
    throw new ErrorOperacionNoImplementada('ActividadCodigo', 'verificarCommitsTipados25PorCiento');
  }

  validarCierreCienPorCiento(): boolean {
    throw new ErrorOperacionNoImplementada('ActividadCodigo', 'validarCierreCienPorCiento');
  }

  clasificarCodigoSinTrazabilidad(): boolean {
    throw new ErrorOperacionNoImplementada('ActividadCodigo', 'clasificarCodigoSinTrazabilidad');
  }
}
