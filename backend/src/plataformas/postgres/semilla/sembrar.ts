// «npm run bd:sembrar [-- --volumen N]»: carga los datos ficticios. Repetible: solo añade lo que falta.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { type Prisma, PrismaClient } from '@prisma/client';
import { casos, type Datos, volumen as datosDeVolumen } from './casos';

const ENTORNOS_PERMITIDOS = ['local', 'pruebas'];
/** Filas por sentencia: PostgreSQL limita los parámetros de una consulta. */
const POR_TANDA = 1000;

export interface OpcionesSemilla {
  url: string;
  entorno: string | undefined;
  volumen?: number;
}

export function leerVolumen(argumentos: string[]): number {
  if (argumentos.length === 0) return 0;
  const [opcion, valor, ...resto] = argumentos;
  if (opcion !== '--volumen' || !/^[1-9]\d*$/.test(valor ?? '') || resto.length) {
    throw new Error('Uso: npm run bd:sembrar -- --volumen N (N entero positivo)');
  }
  return Number(valor);
}

/** «createMany» que no duplica: lo que choca con una llave natural se omite. */
async function insertar<F>(
  delegado: { createMany(a: { data: F[]; skipDuplicates: boolean }): Promise<unknown> },
  filas: F[],
): Promise<void> {
  for (let i = 0; i < filas.length; i += POR_TANDA) {
    await delegado.createMany({ data: filas.slice(i, i + POR_TANDA), skipDuplicates: true });
  }
}

/** Código de negocio → id. */
async function ids<F extends { id: string }>(filas: Promise<F[]>, codigo: (fila: F) => string) {
  const mapa = new Map((await filas).map((fila) => [codigo(fila), fila.id]));
  return (buscado: string): string => {
    const id = mapa.get(buscado);
    if (!id) throw new Error(`La semilla referencia «${buscado}», que no está guardado`);
    return id;
  };
}

const claveHito = (expedienteId: string, etapa: string, ingreso: Date) =>
  `${expedienteId}|${etapa}|${ingreso.toISOString()}`;

async function cargar(db: Prisma.TransactionClient, datos: Datos): Promise<void> {
  const porId = { id: true } as const;

  await insertar(db.moduloFinanciero, datos.modulos);
  const modulo = await ids(
    db.moduloFinanciero.findMany({ select: { ...porId, codigoModulo: true } }),
    (f) => f.codigoModulo,
  );
  await insertar(db.usuarioGestion, datos.usuarios);
  const usuario = await ids(
    db.usuarioGestion.findMany({ select: { ...porId, usuarioInstitucional: true } }),
    (f) => f.usuarioInstitucional,
  );
  await insertar(
    db.desarrollador,
    datos.desarrolladores.map((d) => ({ ...d, capacidadBaseSemanal: 40 })),
  );
  const desarrollador = await ids(
    db.desarrollador.findMany({ select: { ...porId, codigoDesarrollador: true } }),
    (f) => f.codigoDesarrollador,
  );
  await insertar(
    db.proyectoPOA,
    datos.proyectos.map(({ codigoModulo, ...p }) => ({ ...p, moduloFinancieroId: modulo(codigoModulo) })),
  );
  const proyecto = await ids(
    db.proyectoPOA.findMany({ select: { ...porId, codigoPoa: true } }),
    (f) => f.codigoPoa,
  );
  await insertar(
    db.historiaSpec,
    datos.historias.map(({ codigoPoa, ...h }) => ({ ...h, proyectoPoaId: proyecto(codigoPoa) })),
  );
  const historia = await ids(
    db.historiaSpec.findMany({ select: { ...porId, codigoSpec: true } }),
    (f) => f.codigoSpec,
  );
  await insertar(
    db.tareaIssue,
    datos.tareas.map(({ codigoSpec, codigoDesarrollador, ...t }) => ({
      ...t,
      historiaSpecId: historia(codigoSpec),
      desarrolladorAsignadoId: desarrollador(codigoDesarrollador),
    })),
  );
  const tarea = await ids(
    db.tareaIssue.findMany({ select: { ...porId, codigoIssue: true } }),
    (f) => f.codigoIssue,
  );
  await insertar(
    db.expedienteTrazabilidad,
    datos.expedientes.map(({ codigoModulo, codigoIssue, ...e }) => ({
      ...e,
      anonimizadoLopdp: true,
      moduloFinancieroId: modulo(codigoModulo),
      tareaIssueId: codigoIssue === null ? null : tarea(codigoIssue),
    })),
  );
  const expediente = await ids(
    db.expedienteTrazabilidad.findMany({ select: { ...porId, codigoExpediente: true } }),
    (f) => f.codigoExpediente,
  );

  await insertar(
    db.actividadCodigo,
    datos.actividades.map(({ codigoIssue, codigoExpediente, ...a }) => ({
      ...a,
      tareaIssueId: codigoIssue === null ? null : tarea(codigoIssue),
      expedienteId: codigoExpediente === null ? null : expediente(codigoExpediente),
    })),
  );
  const actividad = await ids(
    db.actividadCodigo.findMany({ select: { ...porId, hashCommit: true } }),
    (f) => f.hashCommit,
  );
  await insertar(
    db.actividadDesarrollador,
    datos.participantes.map((p) => ({
      rol: p.rol,
      actividadCodigoId: actividad(p.hashCommit),
      desarrolladorId: desarrollador(p.codigoDesarrollador),
    })),
  );
  await insertar(
    db.incidenteSoporte,
    datos.incidentes.map(({ codigoExpediente, codigoDesarrollador, ...i }) => ({
      ...i,
      activo: true,
      expedienteId: expediente(codigoExpediente),
      desarrolladorId: desarrollador(codigoDesarrollador),
    })),
  );
  await insertar(
    db.reporteCalidad,
    datos.reportesCalidad.map(({ hashCommit, ...r }) => ({ ...r, actividadCodigoId: actividad(hashCommit) })),
  );
  const analisis = await ids(
    db.reporteCalidad.findMany({ select: { ...porId, codigoAnalisis: true } }),
    (f) => f.codigoAnalisis,
  );

  await insertar(
    db.hitoEtapa,
    datos.hitos.map(({ codigoExpediente, ...h }) => ({ ...h, expedienteId: expediente(codigoExpediente) })),
  );
  const hito = await ids(
    db.hitoEtapa.findMany({
      select: { ...porId, expedienteId: true, etapaOficial: true, fechaHoraIngreso: true },
    }),
    (f) => claveHito(f.expedienteId, f.etapaOficial, f.fechaHoraIngreso),
  );
  await insertar(
    db.retornoFallo,
    datos.retornos.map(({ codigoExpediente, fechaHoraIngresoHito, ...r }) => ({
      ...r,
      hitoEtapaId: hito(claveHito(expediente(codigoExpediente), r.etapaOrigenRechazo, fechaHoraIngresoHito)),
    })),
  );
  const retorno = await ids(
    db.retornoFallo.findMany({ select: { ...porId, codigoRetorno: true } }),
    (f) => f.codigoRetorno,
  );

  await insertar(
    db.indicadorDesempeno,
    datos.indicadores.map((i) => ({
      codigoIndicador: i.codigoIndicador,
      pesoAvanceReal: i.pesoAvanceReal,
      pesoCalidadTecnica: i.pesoCalidadTecnica,
      puntajeEficiencia: i.puntajeEficiencia,
      huellaInmutable: i.huellaInmutable,
      versionFormula: i.versionFormula,
      entradas: i.entradas,
      expedienteId: expediente(i.codigoExpediente),
    })),
  );
  const indicador = await ids(
    db.indicadorDesempeno.findMany({ select: { ...porId, codigoIndicador: true } }),
    (f) => f.codigoIndicador,
  );
  await insertar(
    db.indicadorRetorno,
    datos.indicadores.flatMap((i) =>
      i.codigosRetorno.map((c) => ({ indicadorId: indicador(i.codigoIndicador), retornoId: retorno(c) })),
    ),
  );
  await insertar(
    db.indicadorReporteCalidad,
    datos.indicadores.flatMap((i) =>
      i.codigosAnalisis.map((c) => ({
        indicadorId: indicador(i.codigoIndicador),
        reporteCalidadId: analisis(c),
      })),
    ),
  );

  await insertar(
    db.alertaOperativa,
    datos.alertas.map(({ hito: origen, codigoModulo, codigoDesarrollador, gestionadaPor, ...a }) => ({
      ...a,
      moduloFinancieroId: codigoModulo === null ? null : modulo(codigoModulo),
      hitoEtapaId: origen
        ? hito(claveHito(expediente(origen.codigoExpediente), origen.etapaOficial, origen.fechaHoraIngreso))
        : null,
      desarrolladorId: desarrollador(codigoDesarrollador),
      gestionadaPorId: gestionadaPor === null ? null : usuario(gestionadaPor),
    })),
  );
  const alerta = await ids(
    db.alertaOperativa.findMany({ select: { ...porId, codigoAlerta: true } }),
    (f) => f.codigoAlerta,
  );
  await insertar(
    db.despachoNotificacion,
    datos.despachos.map(({ codigoAlerta, ...d }) => ({
      ...d,
      alertaId: alerta(codigoAlerta),
      cifradoTlsMinimo12: true,
    })),
  );
  await insertar(db.sincronizacionFuente, datos.sincronizaciones);
}

/** Carga los casos límite y, si se pide, el volumen. Todo o nada. */
export async function sembrar({ url, entorno, volumen = 0 }: OpcionesSemilla): Promise<void> {
  if (!ENTORNOS_PERMITIDOS.includes(entorno ?? '')) {
    throw new Error(`La semilla solo se carga con ENTORNO ${ENTORNOS_PERMITIDOS.join(' o ')}`);
  }
  const db = new PrismaClient({ datasourceUrl: url, errorFormat: 'minimal' });
  try {
    await db.$transaction(
      async (tx) => {
        await cargar(tx, casos());
        if (volumen > 0) await cargar(tx, datosDeVolumen(volumen));
      },
      { timeout: 300_000 },
    );
  } finally {
    await db.$disconnect();
  }
}

async function principal(): Promise<void> {
  const env = join(__dirname, '..', '..', '..', '..', '..', '.env');
  if (existsSync(env)) process.loadEnvFile(env);
  const volumen = leerVolumen(process.argv.slice(2));
  const url = process.env.URL_BASE_DATOS;
  if (!url) throw new Error('Falta la variable URL_BASE_DATOS: cópiela de .env.example a .env');
  await sembrar({ url, entorno: process.env.ENTORNO, volumen });
  console.log(`Datos ficticios cargados${volumen ? ` con ${volumen} expedientes de volumen` : ''}.`);
}

if (require.main === module) {
  principal().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'No se pudo cargar la semilla');
    process.exitCode = 1;
  });
}
