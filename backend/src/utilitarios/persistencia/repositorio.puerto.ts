// Puertos de specs/002-dominio-esquema-bd/contracts/puertos-persistencia.md (D-03).
import type {
  ActividadRegistro,
  AlertaRegistro,
  DesarrolladorRegistro,
  DespachoRegistro,
  ExpedienteRegistro,
  HistoriaRegistro,
  HitoRegistro,
  IncidenteRegistro,
  IndicadorRegistro,
  IndicadorReporteCalidadRegistro,
  IndicadorRetornoRegistro,
  ModuloRegistro,
  ParticipanteRegistro,
  ProyectoRegistro,
  ReporteCalidadRegistro,
  ReporteIndicadorRegistro,
  ReporteTrimestralRegistro,
  RetornoRegistro,
  SincronizacionFuenteRegistro,
  TareaRegistro,
  UsuarioRegistro,
} from './registros';

export interface Rango {
  desde?: Date; // incluido
  hasta?: Date; // incluido
}

export interface Criterio<R> {
  igual?: Partial<R>;
  rangos?: { [K in keyof R]?: NonNullable<R[K]> extends Date ? Rango : never }; // solo campos de fecha
}

export interface Pagina {
  saltar?: number;
  limite?: number;
}

export interface FiltroExpedientes {
  codigoDesarrollador?: string; // asignado a la tarea; sin tarea, autor del commit o responsable del ticket
  codigoModulo?: string;
  etapa?: string; // etapa actual de la tarea
  periodo?: Rango; // algún hito estuvo abierto dentro del periodo
}

export interface Repositorio<R, C> {
  buscar(clave: C): Promise<R | null>;
  /** En orden de creación. */
  listar(criterio?: Criterio<R>, pagina?: Pagina): Promise<R[]>;
  /** Inserta o actualiza por llave natural; sin cambios no escribe. */
  guardar(registro: R): Promise<void>;
}

export interface RepositorioSoloInsercion<R, C> {
  buscar(clave: C): Promise<R | null>;
  listar(criterio?: Criterio<R>, pagina?: Pagina): Promise<R[]>;
  /** Devuelve «false» si ya existía; nunca modifica. */
  insertar(registro: R): Promise<boolean>;
}

/** «listar» y «filtrar» omiten los reemplazados, salvo que «igual» nombre «codigoExpedienteReemplazo». */
export interface RepositorioExpedientes extends Repositorio<ExpedienteRegistro, string> {
  filtrar(filtro: FiltroExpedientes, pagina?: Pagina): Promise<ExpedienteRegistro[]>; // criterios unidos con «y»
}

export type ClaveParticipante = Pick<ParticipanteRegistro, 'hashCommit' | 'codigoDesarrollador' | 'rol'>;
export type ClaveHito = Pick<HitoRegistro, 'codigoExpediente' | 'etapaOficial' | 'fechaHoraIngreso'>;

/** Uno por tabla. La clave es la llave natural; la de un expediente es «llaveNaturalCompuesta». */
export interface Repositorios {
  modulos: Repositorio<ModuloRegistro, string>;
  proyectos: Repositorio<ProyectoRegistro, string>;
  historias: Repositorio<HistoriaRegistro, string>;
  tareas: Repositorio<TareaRegistro, string>;
  desarrolladores: Repositorio<DesarrolladorRegistro, string>;
  actividades: Repositorio<ActividadRegistro, string>;
  participantes: Repositorio<ParticipanteRegistro, ClaveParticipante>;
  incidentes: Repositorio<IncidenteRegistro, string>;
  reportesCalidad: Repositorio<ReporteCalidadRegistro, string>;
  expedientes: RepositorioExpedientes;
  hitos: Repositorio<HitoRegistro, ClaveHito>;
  retornos: Repositorio<RetornoRegistro, string>;
  indicadores: RepositorioSoloInsercion<IndicadorRegistro, string>;
  indicadoresRetornos: RepositorioSoloInsercion<
    IndicadorRetornoRegistro,
    Pick<IndicadorRetornoRegistro, 'codigoIndicador' | 'codigoRetorno'>
  >;
  indicadoresReportesCalidad: RepositorioSoloInsercion<
    IndicadorReporteCalidadRegistro,
    Pick<IndicadorReporteCalidadRegistro, 'codigoIndicador' | 'codigoAnalisis'>
  >;
  alertas: Repositorio<AlertaRegistro, string>;
  despachos: RepositorioSoloInsercion<DespachoRegistro, string>;
  usuarios: Repositorio<UsuarioRegistro, string>;
  reportes: Repositorio<ReporteTrimestralRegistro, string>;
  reportesIndicadores: Repositorio<
    ReporteIndicadorRegistro,
    Pick<ReporteIndicadorRegistro, 'codigoInforme' | 'codigoIndicador'>
  >;
  /** Clave: «fuente». */
  sincronizaciones: Repositorio<SincronizacionFuenteRegistro, string>;
}

export interface IRepositorioConsolidado {
  readonly repositorios: Repositorios; // fuera de transacción
  /** Todo o nada: si el trabajo lanza o alguna operación falla (aunque se ignore), no queda ningún cambio. */
  enTransaccion<T>(trabajo: (repositorios: Repositorios) => Promise<T>): Promise<T>;
}

/** Token de inyección que exporta «ModuloPersistencia». */
export const IRepositorioConsolidado = Symbol('IRepositorioConsolidado');
