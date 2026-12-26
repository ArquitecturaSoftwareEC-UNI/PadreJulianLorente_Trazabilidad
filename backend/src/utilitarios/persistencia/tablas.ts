// Descripción de las 21 tablas que comparten la implementación real y la de memoria.
import type * as R from './registros';
import type { Rango, Repositorios } from './repositorio.puerto';

export type NombreTabla = keyof Repositorios;
export type Fila = Record<string, unknown>;

/** «Criterio» tal como lo recibe la implementación, sin saber de qué tabla es. */
export interface CriterioGenerico {
  igual?: Fila;
  rangos?: Record<string, Rango>;
}

export interface Referencia {
  /** Campo propio → campo que le corresponde en la tabla referida. */
  campos: Readonly<Record<string, string>>;
  tabla: NombreTabla;
  /** Nombre de la relación y de su columna en el esquema. */
  relacion: string;
  columna: string;
}

export interface Tabla {
  modelo: string;
  campos: readonly string[];
  llave: readonly string[];
  otrasUnicas: readonly (readonly string[])[];
  referencias: readonly Referencia[];
  soloInsercion: boolean;
  /** Tiene «actualizado_en». */
  actualizable: boolean;
}

/** Obliga a enumerar todos los campos del registro: si se añade uno, deja de compilar. */
const campos = <T>(todos: Record<Exclude<keyof T, 'creadoEn' | 'actualizadoEn'>, true>) => Object.keys(todos);

const referencia = (
  tabla: NombreTabla,
  relacion: string,
  columna: string,
  camposReferidos: Record<string, string>,
): Referencia => ({ tabla, relacion, columna, campos: camposReferidos });

const tabla = (definicion: Pick<Tabla, 'modelo' | 'campos' | 'llave'> & Partial<Tabla>): Tabla => ({
  otrasUnicas: [],
  referencias: [],
  soloInsercion: false,
  actualizable: !definicion.soloInsercion,
  ...definicion,
});

// Referencias que se repiten.
const aModulo = referencia('modulos', 'modulo', 'moduloFinancieroId', { codigoModulo: 'codigoModulo' });
const aTarea = referencia('tareas', 'tarea', 'tareaIssueId', { codigoIssue: 'codigoIssue' });
const aExpediente = referencia('expedientes', 'expediente', 'expedienteId', {
  codigoExpediente: 'codigoExpediente',
});
const aDesarrollador = referencia('desarrolladores', 'desarrollador', 'desarrolladorId', {
  codigoDesarrollador: 'codigoDesarrollador',
});
const aActividad = referencia('actividades', 'actividad', 'actividadCodigoId', { hashCommit: 'hashCommit' });
const aHito = referencia('hitos', 'hito', 'hitoEtapaId', {
  codigoExpediente: 'codigoExpediente',
  etapaHito: 'etapaOficial',
  fechaHoraIngresoHito: 'fechaHoraIngreso',
});
const aIndicador = referencia('indicadores', 'indicador', 'indicadorId', {
  codigoIndicador: 'codigoIndicador',
});

export const TABLAS: Record<NombreTabla, Tabla> = {
  modulos: tabla({
    modelo: 'moduloFinanciero',
    campos: campos<R.ModuloRegistro>({ codigoModulo: true, nombreCore: true }),
    llave: ['codigoModulo'],
    otrasUnicas: [['nombreCore']],
  }),
  proyectos: tabla({
    modelo: 'proyectoPOA',
    campos: campos<R.ProyectoRegistro>({
      codigoPoa: true,
      codigoModulo: true,
      nombreProyecto: true,
      prioridadEstrategica: true,
      avancePlanificadoVsReal: true,
      fechaInicio: true,
      fechaFin: true,
      enlaceOrigen: true,
    }),
    llave: ['codigoPoa'],
    referencias: [aModulo],
  }),
  historias: tabla({
    modelo: 'historiaSpec',
    campos: campos<R.HistoriaRegistro>({
      codigoSpec: true,
      codigoPoa: true,
      tipoRequerimiento: true,
      horasEstimadasBase: true,
      fechaCompromiso: true,
      porcentajeCumplimiento: true,
      enlaceOrigen: true,
    }),
    llave: ['codigoSpec'],
    referencias: [referencia('proyectos', 'proyecto', 'proyectoPoaId', { codigoPoa: 'codigoPoa' })],
  }),
  tareas: tabla({
    modelo: 'tareaIssue',
    campos: campos<R.TareaRegistro>({
      codigoIssue: true,
      codigoSpec: true,
      codigoDesarrolladorAsignado: true,
      complejidad: true,
      etapaActual: true,
      porcentajeReportado: true,
      avanceRealVerificado: true,
      asunto: true,
      horasEstimadas: true,
      fechaInicio: true,
      fechaFin: true,
      predecesoras: true,
      enlaceOrigen: true,
    }),
    llave: ['codigoIssue'],
    referencias: [
      referencia('historias', 'historia', 'historiaSpecId', { codigoSpec: 'codigoSpec' }),
      referencia('desarrolladores', 'desarrolladorAsignado', 'desarrolladorAsignadoId', {
        codigoDesarrolladorAsignado: 'codigoDesarrollador',
      }),
    ],
  }),
  desarrolladores: tabla({
    modelo: 'desarrollador',
    campos: campos<R.DesarrolladorRegistro>({
      codigoDesarrollador: true,
      nombreCompleto: true,
      capacidadBaseSemanal: true,
      horasEfectivasSemana: true,
      semaforo: true,
    }),
    llave: ['codigoDesarrollador'],
  }),
  actividades: tabla({
    modelo: 'actividadCodigo',
    campos: campos<R.ActividadRegistro>({
      hashCommit: true,
      codigoIssue: true,
      codigoExpediente: true,
      ramaActiva: true,
      codigoMergeRequest: true,
      tipoCommit: true,
      mrAprobado: true,
      pipelineCicdExitoso: true,
      repositorio: true,
      revisionPendiente: true,
      enlaceOrigen: true,
    }),
    llave: ['hashCommit'],
    referencias: [aTarea, aExpediente],
  }),
  participantes: tabla({
    modelo: 'actividadDesarrollador',
    campos: campos<R.ParticipanteRegistro>({ hashCommit: true, codigoDesarrollador: true, rol: true }),
    llave: ['hashCommit', 'codigoDesarrollador', 'rol'],
    referencias: [aActividad, aDesarrollador],
    actualizable: false,
  }),
  incidentes: tabla({
    modelo: 'incidenteSoporte',
    campos: campos<R.IncidenteRegistro>({
      codigoGlpi: true,
      codigoIssue: true,
      codigoExpediente: true,
      codigoDesarrollador: true,
      esCriticoCoreFinanciero: true,
      activo: true,
      horasEstimadasManual: true,
      asunto: true,
      enlaceOrigen: true,
    }),
    llave: ['codigoGlpi'],
    referencias: [aTarea, aExpediente, aDesarrollador],
  }),
  reportesCalidad: tabla({
    modelo: 'reporteCalidad',
    campos: campos<R.ReporteCalidadRegistro>({
      codigoAnalisis: true,
      hashCommit: true,
      bugsCriticosAbiertos: true,
      vulnerabilidadesAbiertas: true,
      fechaInspeccion: true,
      enlaceOrigen: true,
    }),
    llave: ['codigoAnalisis'],
    referencias: [aActividad],
  }),
  expedientes: tabla({
    modelo: 'expedienteTrazabilidad',
    campos: campos<R.ExpedienteRegistro>({
      llaveNaturalCompuesta: true,
      codigoExpediente: true,
      codigoModulo: true,
      codigoIssue: true,
      estadoSincronizacion: true,
      anonimizadoLopdp: true,
      tieneBrechaEvidencia: true,
      codigoExpedienteReemplazo: true,
    }),
    llave: ['llaveNaturalCompuesta'],
    otrasUnicas: [['codigoExpediente'], ['codigoIssue']],
    referencias: [
      aModulo,
      aTarea,
      referencia('expedientes', 'reemplazadoPor', 'reemplazadoPorId', {
        codigoExpedienteReemplazo: 'codigoExpediente',
      }),
    ],
  }),
  hitos: tabla({
    modelo: 'hitoEtapa',
    campos: campos<R.HitoRegistro>({
      codigoExpediente: true,
      etapaOficial: true,
      fechaHoraIngreso: true,
      fechaHoraSalida: true,
      diasHabilesPermanencia: true,
    }),
    llave: ['codigoExpediente', 'etapaOficial', 'fechaHoraIngreso'],
    referencias: [aExpediente],
  }),
  retornos: tabla({
    modelo: 'retornoFallo',
    campos: campos<R.RetornoRegistro>({
      codigoRetorno: true,
      codigoExpediente: true,
      etapaHito: true,
      fechaHoraIngresoHito: true,
      etapaOrigenRechazo: true,
      motivoRechazo: true,
      fechaHoraRetorno: true,
      penalizacionCalidad: true,
    }),
    llave: ['codigoRetorno'],
    otrasUnicas: [['codigoExpediente', 'etapaHito', 'fechaHoraIngresoHito', 'fechaHoraRetorno']],
    referencias: [aHito],
  }),
  indicadores: tabla({
    modelo: 'indicadorDesempeno',
    campos: campos<R.IndicadorRegistro>({
      codigoIndicador: true,
      codigoExpediente: true,
      pesoAvanceReal: true,
      pesoCalidadTecnica: true,
      puntajeEficiencia: true,
      huellaInmutable: true,
      versionFormula: true,
      entradas: true,
    }),
    llave: ['codigoIndicador'],
    otrasUnicas: [['codigoExpediente', 'huellaInmutable']],
    referencias: [aExpediente],
    soloInsercion: true,
  }),
  indicadoresRetornos: tabla({
    modelo: 'indicadorRetorno',
    campos: campos<R.IndicadorRetornoRegistro>({ codigoIndicador: true, codigoRetorno: true }),
    llave: ['codigoIndicador', 'codigoRetorno'],
    referencias: [
      aIndicador,
      referencia('retornos', 'retorno', 'retornoId', { codigoRetorno: 'codigoRetorno' }),
    ],
    soloInsercion: true,
  }),
  indicadoresReportesCalidad: tabla({
    modelo: 'indicadorReporteCalidad',
    campos: campos<R.IndicadorReporteCalidadRegistro>({ codigoIndicador: true, codigoAnalisis: true }),
    llave: ['codigoIndicador', 'codigoAnalisis'],
    referencias: [
      aIndicador,
      referencia('reportesCalidad', 'reporteCalidad', 'reporteCalidadId', {
        codigoAnalisis: 'codigoAnalisis',
      }),
    ],
    soloInsercion: true,
  }),
  alertas: tabla({
    modelo: 'alertaOperativa',
    campos: campos<R.AlertaRegistro>({
      codigoAlerta: true,
      codigoExpediente: true,
      etapaHito: true,
      fechaHoraIngresoHito: true,
      codigoDesarrollador: true,
      gestionadaPor: true,
      gestionadaEn: true,
      motivo: true,
      mensajeEjecutivoClaro: true,
      estado: true,
      emitidaEn: true,
      claveAntispam: true,
      criticidad: true,
      codigoModulo: true,
    }),
    llave: ['codigoAlerta'],
    referencias: [
      aModulo,
      aHito,
      aDesarrollador,
      referencia('usuarios', 'gestionadaPor', 'gestionadaPorId', { gestionadaPor: 'usuarioInstitucional' }),
    ],
  }),
  despachos: tabla({
    modelo: 'despachoNotificacion',
    campos: campos<R.DespachoRegistro>({
      codigoDespacho: true,
      codigoAlerta: true,
      canal: true,
      destinatarioInstitucional: true,
      cifradoTlsMinimo12: true,
      resultadoEntrega: true,
      registradoEn: true,
    }),
    llave: ['codigoDespacho'],
    referencias: [referencia('alertas', 'alerta', 'alertaId', { codigoAlerta: 'codigoAlerta' })],
    soloInsercion: true,
  }),
  usuarios: tabla({
    modelo: 'usuarioGestion',
    campos: campos<R.UsuarioRegistro>({
      usuarioInstitucional: true,
      rolAutorizado: true,
      filtrosCombinadosActivos: true,
    }),
    llave: ['usuarioInstitucional'],
  }),
  reportes: tabla({
    modelo: 'reporteTrimestral',
    campos: campos<R.ReporteTrimestralRegistro>({
      codigoInforme: true,
      usuarioInstitucional: true,
      periodoTrimestre: true,
      totalProyectosPoa: true,
      totalRequerimientosReq: true,
      totalIniciativasIniTi: true,
      totalIncidentesGlpi: true,
      porcentajeCumplimiento: true,
      certificacionesATiempo: true,
      certificacionesAtrasadas: true,
    }),
    llave: ['codigoInforme'],
    referencias: [
      referencia('usuarios', 'usuario', 'usuarioGestionId', { usuarioInstitucional: 'usuarioInstitucional' }),
    ],
  }),
  reportesIndicadores: tabla({
    modelo: 'reporteIndicador',
    campos: campos<R.ReporteIndicadorRegistro>({ codigoInforme: true, codigoIndicador: true }),
    llave: ['codigoInforme', 'codigoIndicador'],
    referencias: [
      referencia('reportes', 'reporte', 'reporteId', { codigoInforme: 'codigoInforme' }),
      aIndicador,
    ],
    actualizable: false,
  }),
  sincronizaciones: tabla({
    modelo: 'sincronizacionFuente',
    campos: campos<R.SincronizacionFuenteRegistro>({
      fuente: true,
      ultimaConsolidacion: true,
      ultimoIntento: true,
      resultadoUltimoIntento: true,
      usaRespaldo: true,
    }),
    llave: ['fuente'],
  }),
};

/** Solo los campos declarados: un registro leído trae además sus fechas. */
export function soloCampos(nombre: NombreTabla, registro: object): Fila {
  const origen = registro as Fila;
  return Object.fromEntries(TABLAS[nombre].campos.map((campo) => [campo, origen[campo] ?? null]));
}

/** La llave natural como «campo → valor»; la de un solo campo llega como texto. */
export function llaveDe(nombre: NombreTabla, clave: unknown): Fila {
  const { llave } = TABLAS[nombre];
  if (typeof clave === 'string') return { [llave[0]]: clave };
  return Object.fromEntries(llave.map((campo) => [campo, (clave as Fila)[campo] ?? null]));
}

/** Igualdad de dos valores de un campo: las fechas y las listas, por contenido. */
export function mismoValor(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((valor, i) => mismoValor(valor, b[i]));
  }
  return a === b;
}

export function exigirRango(rango: Rango | undefined): void {
  if (rango?.desde && rango.hasta && rango.desde > rango.hasta) {
    throw new RangeError('El inicio del rango es posterior a su fin');
  }
}
