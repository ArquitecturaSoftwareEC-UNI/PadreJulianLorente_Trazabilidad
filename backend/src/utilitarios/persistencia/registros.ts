// Un registro plano por tabla (specs/002-dominio-esquema-bd/data-model.md), con todas sus columnas, incluidas las «†».
// Las relaciones van con el código de negocio, nunca con «id»; los decimales son «number» y las enumeraciones, «string».

/** Las pone el almacén: al guardar se ignoran. */
interface FechaCreacion {
  readonly creadoEn?: Date;
}
interface Fechas extends FechaCreacion {
  readonly actualizadoEn?: Date;
}

export interface ModuloRegistro extends Fechas {
  codigoModulo: string;
  nombreCore: string;
}

export interface ProyectoRegistro extends Fechas {
  codigoPoa: string;
  codigoModulo: string;
  nombreProyecto: string;
  prioridadEstrategica: number;
  avancePlanificadoVsReal: number | null;
  fechaInicio: Date | null;
  fechaFin: Date | null;
  /** Dirección del elemento en su plataforma de origen. */
  enlaceOrigen: string | null;
}

export interface HistoriaRegistro extends Fechas {
  codigoSpec: string;
  codigoPoa: string;
  tipoRequerimiento: string;
  horasEstimadasBase: number | null;
  fechaCompromiso: Date | null;
  porcentajeCumplimiento: number | null;
  /** Dirección del elemento en su plataforma de origen. */
  enlaceOrigen: string | null;
}

export interface TareaRegistro extends Fechas {
  codigoIssue: string;
  codigoSpec: string | null;
  codigoDesarrolladorAsignado: string | null;
  complejidad: string | null;
  etapaActual: string;
  porcentajeReportado: number;
  avanceRealVerificado: number | null;
  /** Solo tras la compuerta de privacidad. */
  asunto: string | null;
  horasEstimadas: number | null;
  fechaInicio: Date | null;
  fechaFin: Date | null;
  /** «#ID» de las tareas de las que depende. */
  predecesoras: string[];
  /** Dirección del elemento en su plataforma de origen. */
  enlaceOrigen: string | null;
}

export interface DesarrolladorRegistro extends Fechas {
  codigoDesarrollador: string;
  nombreCompleto: string;
  capacidadBaseSemanal: number;
  horasEfectivasSemana: number | null;
  semaforo: string | null;
}

export interface ActividadRegistro extends Fechas {
  hashCommit: string;
  codigoIssue: string | null;
  /** Solo en la evidencia sin tarea. */
  codigoExpediente: string | null;
  ramaActiva: string;
  codigoMergeRequest: string | null;
  tipoCommit: string | null;
  mrAprobado: boolean;
  pipelineCicdExitoso: boolean;
  repositorio: string | null;
  /** La solicitud de fusión sigue pendiente de revisión (RF-003). */
  revisionPendiente: boolean;
  /** Dirección del commit en su plataforma de origen. */
  enlaceOrigen: string | null;
}

export interface ParticipanteRegistro extends FechaCreacion {
  hashCommit: string;
  codigoDesarrollador: string;
  rol: string;
}

export interface IncidenteRegistro extends Fechas {
  codigoGlpi: string;
  codigoIssue: string | null;
  /** Solo en el ticket sin tarea. */
  codigoExpediente: string | null;
  codigoDesarrollador: string | null;
  esCriticoCoreFinanciero: boolean;
  activo: boolean;
  horasEstimadasManual: number | null;
  /** Solo tras la compuerta de privacidad. */
  asunto: string | null;
  /** Dirección del elemento en su plataforma de origen. */
  enlaceOrigen: string | null;
}

export interface ReporteCalidadRegistro extends Fechas {
  codigoAnalisis: string;
  hashCommit: string;
  bugsCriticosAbiertos: number;
  vulnerabilidadesAbiertas: number;
  fechaInspeccion: Date;
  /** Dirección del elemento en su plataforma de origen. */
  enlaceOrigen: string | null;
}

export interface ExpedienteRegistro extends Fechas {
  llaveNaturalCompuesta: string;
  codigoExpediente: string;
  codigoModulo: string;
  codigoIssue: string | null;
  estadoSincronizacion: string;
  anonimizadoLopdp: boolean;
  tieneBrechaEvidencia: boolean;
  /** Código del expediente que lo sustituye, cuando el trabajo sin tarea recibe una. */
  codigoExpedienteReemplazo: string | null;
}

export interface HitoRegistro extends Fechas {
  codigoExpediente: string;
  etapaOficial: string;
  fechaHoraIngreso: Date;
  fechaHoraSalida: Date | null;
  diasHabilesPermanencia: number | null;
}

export interface RetornoRegistro extends Fechas {
  codigoRetorno: string;
  /** El hito se identifica con estos tres campos. */
  codigoExpediente: string;
  etapaHito: string;
  fechaHoraIngresoHito: Date;
  etapaOrigenRechazo: string;
  motivoRechazo: string;
  fechaHoraRetorno: Date;
  penalizacionCalidad: number;
}

export interface IndicadorRegistro extends FechaCreacion {
  codigoIndicador: string;
  codigoExpediente: string;
  pesoAvanceReal: number;
  pesoCalidadTecnica: number;
  puntajeEficiencia: number;
  huellaInmutable: string;
  versionFormula: string;
  entradas: Record<string, unknown>;
}

export interface IndicadorRetornoRegistro extends FechaCreacion {
  codigoIndicador: string;
  codigoRetorno: string;
}

export interface IndicadorReporteCalidadRegistro extends FechaCreacion {
  codigoIndicador: string;
  codigoAnalisis: string;
}

export interface AlertaRegistro extends Fechas {
  codigoAlerta: string;
  /** Hito que la originó: los tres campos van llenos o los tres vacíos. */
  codigoExpediente: string | null;
  etapaHito: string | null;
  fechaHoraIngresoHito: Date | null;
  codigoDesarrollador: string | null;
  /** «usuarioInstitucional» de quien la gestionó. */
  gestionadaPor: string | null;
  gestionadaEn: Date | null;
  motivo: string;
  mensajeEjecutivoClaro: string;
  estado: string;
  emitidaEn: Date;
  claveAntispam: string;
  /** «Critica», «Alta» o «Media»; vacía hasta que «031» la asigne. */
  criticidad: string | null;
  codigoModulo: string | null;
}

export interface DespachoRegistro extends FechaCreacion {
  codigoDespacho: string;
  codigoAlerta: string;
  canal: string;
  destinatarioInstitucional: string;
  cifradoTlsMinimo12: boolean;
  resultadoEntrega: string;
  registradoEn: Date;
}

export interface UsuarioRegistro extends Fechas {
  usuarioInstitucional: string;
  rolAutorizado: string;
  filtrosCombinadosActivos: string | null;
}

export interface ReporteTrimestralRegistro extends Fechas {
  codigoInforme: string;
  usuarioInstitucional: string;
  periodoTrimestre: string;
  totalProyectosPoa: number;
  totalRequerimientosReq: number;
  totalIniciativasIniTi: number;
  totalIncidentesGlpi: number;
  porcentajeCumplimiento: number;
  certificacionesATiempo: number;
  certificacionesAtrasadas: number;
}

export interface ReporteIndicadorRegistro extends FechaCreacion {
  codigoInforme: string;
  codigoIndicador: string;
}

/** Marca de la última sincronización de una fuente (D-09). */
export interface SincronizacionFuenteRegistro extends Fechas {
  fuente: string;
  ultimaConsolidacion: Date | null;
  ultimoIntento: Date;
  resultadoUltimoIntento: string;
  usaRespaldo: boolean;
}
