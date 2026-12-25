// Tipos abstractos con los que este dominio nombra a clases de dominios superiores sin importarlas
// (D-05, research R-03). Los cumplen las clases de «ejecucion-tecnica» y «trazabilidad-metricas».

/** Lo cumple «ExpedienteTrazabilidad». */
export interface ExpedienteConsolidable {
  readonly codigoExpediente: string;
  readonly llaveNaturalCompuesta: string;
}

/** Lo cumple «ActividadCodigo». Sin tipo de commit no respalda avance (D-08). */
export interface EvidenciaCodigo {
  readonly ramaActiva: string;
  readonly codigoMergeRequest: string | undefined;
  readonly tipoCommit: string | undefined;
  readonly mrAprobado: boolean;
  readonly pipelineCICDExitoso: boolean;
}

/** Lo cumple «IncidenteSoporte». Una tarea admite varios (D-08). */
export interface IncidenteReferenciado {
  readonly codigoGLPI: string;
  readonly esCriticoCoreFinanciero: boolean;
}
