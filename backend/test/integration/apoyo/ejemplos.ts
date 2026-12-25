import type { Prisma, PrismaClient } from '@prisma/client';

// Filas mínimas y ficticias para las pruebas. Cada llamada usa códigos nuevos.
type Db = PrismaClient | Prisma.TransactionClient;

let secuencia = 0;
export const codigo = (prefijo: string) => `${prefijo}-${++secuencia}`;

/** Fechados fuera de toda retención, para poder probar borrados. */
export const ANTIGUO = new Date('2020-01-06T12:00:00Z');
export const ahora = () => new Date();

export async function modulo(db: Db) {
  return db.moduloFinanciero.upsert({
    where: { codigoModulo: 'MOD-SWI' },
    update: {},
    create: { codigoModulo: 'MOD-SWI', nombreCore: 'SWI' },
  });
}

export async function historia(db: Db) {
  const proyecto = await db.proyectoPOA.create({
    data: {
      codigoPoa: codigo('POA'),
      nombreProyecto: 'Proyecto ficticio',
      prioridadEstrategica: 1,
      moduloFinancieroId: (await modulo(db)).id,
    },
  });
  return db.historiaSpec.create({
    data: {
      proyectoPoaId: proyecto.id,
      codigoSpec: codigo('REQ'),
      tipoRequerimiento: 'REQ_Requerimiento',
      horasEstimadasBase: 16,
      fechaCompromiso: ahora(),
    },
  });
}

export async function desarrollador(db: Db) {
  return db.desarrollador.create({
    data: {
      codigoDesarrollador: codigo('DEV'),
      nombreCompleto: 'Persona Ficticia',
      capacidadBaseSemanal: 40,
    },
  });
}

export function datosTarea(extra: Partial<Prisma.TareaIssueUncheckedCreateInput> = {}) {
  return {
    codigoIssue: codigo('#'),
    complejidad: 'Media_5pts',
    etapaActual: '2_Desarrollo',
    porcentajeReportado: 0,
    ...extra,
  };
}

export async function tarea(db: Db, extra: Partial<Prisma.TareaIssueUncheckedCreateInput> = {}) {
  return db.tareaIssue.create({ data: datosTarea(extra) });
}

export async function expediente(
  db: Db,
  extra: Partial<Prisma.ExpedienteTrazabilidadUncheckedCreateInput> = {},
) {
  return db.expedienteTrazabilidad.create({
    data: {
      moduloFinancieroId: (await modulo(db)).id,
      codigoExpediente: codigo('EXP'),
      llaveNaturalCompuesta: codigo('llave'),
      estadoSincronizacion: 'ConsolidadoCompleto',
      anonimizadoLopdp: true,
      tieneBrechaEvidencia: false,
      ...extra,
    },
  });
}

export function datosHito(
  expedienteId: string,
  extra: Partial<Prisma.HitoEtapaUncheckedCreateInput> = {},
): Prisma.HitoEtapaUncheckedCreateInput {
  return { expedienteId, etapaOficial: '2_Desarrollo', fechaHoraIngreso: ANTIGUO, ...extra };
}

export function datosRetorno(
  hitoEtapaId: string,
  extra: Partial<Prisma.RetornoFalloUncheckedCreateInput> = {},
): Prisma.RetornoFalloUncheckedCreateInput {
  return {
    hitoEtapaId,
    codigoRetorno: codigo('RET'),
    etapaOrigenRechazo: '3_Certificacion',
    motivoRechazo: 'Prueba ficticia fallida',
    fechaHoraRetorno: ANTIGUO,
    penalizacionCalidad: -10,
    ...extra,
  };
}

export function datosIndicador(
  expedienteId: string,
  extra: Partial<Prisma.IndicadorDesempenoUncheckedCreateInput> = {},
): Prisma.IndicadorDesempenoUncheckedCreateInput {
  return {
    expedienteId,
    codigoIndicador: codigo('IND'),
    pesoAvanceReal: 70,
    pesoCalidadTecnica: 30,
    puntajeEficiencia: 97,
    huellaInmutable: codigo('huella'),
    versionFormula: 'D-01',
    entradas: { avanceReal: 100, avancePlanificado: 100, retornos: 1, hallazgos: 0 },
    ...extra,
  };
}

export function datosActividad(
  extra: Partial<Prisma.ActividadCodigoUncheckedCreateInput> = {},
): Prisma.ActividadCodigoUncheckedCreateInput {
  return {
    hashCommit: codigo('commit'),
    ramaActiva: 'feature/ficticia',
    tipoCommit: 'feat',
    mrAprobado: false,
    pipelineCicdExitoso: false,
    ...extra,
  };
}

export function datosIncidente(
  extra: Partial<Prisma.IncidenteSoporteUncheckedCreateInput> = {},
): Prisma.IncidenteSoporteUncheckedCreateInput {
  return { codigoGlpi: codigo('GLPI'), esCriticoCoreFinanciero: false, activo: true, ...extra };
}

export async function reporteCalidad(db: Db, actividadCodigoId: string) {
  return db.reporteCalidad.create({
    data: {
      actividadCodigoId,
      codigoAnalisis: codigo('AN'),
      bugsCriticosAbiertos: 0,
      vulnerabilidadesAbiertas: 0,
      fechaInspeccion: ANTIGUO,
    },
  });
}

export function datosAlerta(
  extra: Partial<Prisma.AlertaOperativaUncheckedCreateInput> = {},
): Prisma.AlertaOperativaUncheckedCreateInput {
  return {
    codigoAlerta: codigo('AL'),
    motivo: 'RetornoPorFallo',
    mensajeEjecutivoClaro: 'Mensaje ficticio',
    estado: 'Emitida',
    emitidaEn: ahora(),
    claveAntispam: codigo('antispam'),
    ...extra,
  };
}

export function datosDespacho(
  alertaId: string,
  extra: Partial<Prisma.DespachoNotificacionUncheckedCreateInput> = {},
): Prisma.DespachoNotificacionUncheckedCreateInput {
  return {
    alertaId,
    codigoDespacho: codigo('DES'),
    canal: 'CanalMensajeriaCorporativo',
    destinatarioInstitucional: 'jefatura-ficticia',
    cifradoTlsMinimo12: true,
    resultadoEntrega: 'Enviada',
    registradoEn: ahora(),
    ...extra,
  };
}

export async function usuario(db: Db) {
  return db.usuarioGestion.create({
    data: { usuarioInstitucional: codigo('jefatura'), rolAutorizado: 'PMO' },
  });
}

export function datosReporte(
  usuarioGestionId: string,
  extra: Partial<Prisma.ReporteTrimestralUncheckedCreateInput> = {},
): Prisma.ReporteTrimestralUncheckedCreateInput {
  return {
    usuarioGestionId,
    codigoInforme: codigo('REP'),
    periodoTrimestre: '2026-T4',
    totalProyectosPoa: 1,
    totalRequerimientosReq: 1,
    totalIniciativasIniTi: 0,
    totalIncidentesGlpi: 0,
    porcentajeCumplimiento: 100,
    certificacionesATiempo: 1,
    certificacionesAtrasadas: 0,
    ...extra,
  };
}
