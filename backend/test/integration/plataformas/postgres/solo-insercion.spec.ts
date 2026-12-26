import type { Prisma } from '@prisma/client';
import { type BaseDePruebas, crearBaseDePruebas } from '../../apoyo/base-de-datos';
import {
  codigo,
  datosActividad,
  datosAlerta,
  datosDespacho,
  datosHito,
  datosIncidente,
  datosIndicador,
  datosReporte,
  datosRetorno,
  expediente,
  reporteCalidad,
  tarea,
  usuario,
} from '../../apoyo/ejemplos';

// Historial de solo inserción, permisos y retención (FR-009, FR-010; data-model.md «Retención»).
let base: BaseDePruebas;
beforeAll(async () => {
  base = await crearBaseDePruebas();
}, 120_000);
afterAll(async () => base.borrar(), 60_000);

type Rol = 'trazabilidad_app' | 'trazabilidad_depuracion';

/** Ejecuta con los permisos de un rol, como el usuario que lo hereda. */
function como<T>(rol: Rol, trabajo: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return base.db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL ROLE ${rol}`);
    return trabajo(tx);
  });
}

const haceMeses = (meses: number) => {
  const fecha = new Date();
  fecha.setMonth(fecha.getMonth() - meses);
  return fecha;
};

const SIN_PERMISO = /permission denied|permiso denegado/;
const SOLO_INSERCION = /solo inserción/;
const RETENCION = /Retención/;

const TABLAS = [
  'modulo_financiero',
  'proyecto_poa',
  'historia_spec',
  'tarea_issue',
  'desarrollador',
  'actividad_codigo',
  'actividad_desarrollador',
  'incidente_soporte',
  'reporte_calidad',
  'expediente_trazabilidad',
  'hito_etapa',
  'retorno_fallo',
  'indicador_desempeno',
  'indicador_retorno',
  'indicador_reporte_calidad',
  'alerta_operativa',
  'despacho_notificacion',
  'usuario_gestion',
  'reporte_trimestral',
  'reporte_indicador',
  'sincronizacion_fuente',
];
const HISTORIAL = [
  'indicador_desempeno',
  'indicador_retorno',
  'indicador_reporte_calidad',
  'despacho_notificacion',
];
const RAICES = [
  'expediente_trazabilidad',
  'alerta_operativa',
  'actividad_codigo',
  'incidente_soporte',
  'reporte_trimestral',
];

/** Un registro de cada tabla protegida, fechado hace «meses» meses. Devuelve el id por tabla. */
async function registrosDe(meses: number): Promise<Record<string, string>> {
  const { db } = base;
  const fecha = haceMeses(meses);
  const exp = await expediente(db, { actualizadoEn: fecha });
  const hito = await db.hitoEtapa.create({ data: datosHito(exp.id) });
  const retorno = await db.retornoFallo.create({ data: datosRetorno(hito.id) });
  const actividad = await db.actividadCodigo.create({ data: datosActividad({ actualizadoEn: fecha }) });
  const analisis = await reporteCalidad(db, actividad.id);
  const indicador = await db.indicadorDesempeno.create({
    data: datosIndicador(exp.id, { creadoEn: fecha }),
  });
  const conRetorno = await db.indicadorRetorno.create({
    data: { indicadorId: indicador.id, retornoId: retorno.id, creadoEn: fecha },
  });
  const conAnalisis = await db.indicadorReporteCalidad.create({
    data: { indicadorId: indicador.id, reporteCalidadId: analisis.id, creadoEn: fecha },
  });
  const alerta = await db.alertaOperativa.create({ data: datosAlerta({ emitidaEn: fecha }) });
  const despacho = await db.despachoNotificacion.create({
    data: datosDespacho(alerta.id, { registradoEn: fecha }),
  });
  const incidente = await db.incidenteSoporte.create({ data: datosIncidente({ actualizadoEn: fecha }) });
  const reporte = await db.reporteTrimestral.create({
    data: datosReporte((await usuario(db)).id, { creadoEn: fecha }),
  });
  return {
    expediente_trazabilidad: exp.id,
    actividad_codigo: actividad.id,
    indicador_desempeno: indicador.id,
    indicador_retorno: conRetorno.id,
    indicador_reporte_calidad: conAnalisis.id,
    alerta_operativa: alerta.id,
    despacho_notificacion: despacho.id,
    incidente_soporte: incidente.id,
    reporte_trimestral: reporte.id,
  };
}

const borrar = (db: Prisma.TransactionClient, tabla: string, id: string) =>
  db.$executeRawUnsafe(`DELETE FROM ${tabla} WHERE id = $1::uuid`, id);

describe('historial de solo inserción', () => {
  let ids: Record<string, string>;
  beforeAll(async () => {
    ids = await registrosDe(1);
  });

  it.each(HISTORIAL)('nadie modifica %s, ni el propietario', async (tabla) => {
    const sentencia = `UPDATE ${tabla} SET creado_en = now() WHERE id = $1::uuid`;
    await expect(base.db.$executeRawUnsafe(sentencia, ids[tabla])).rejects.toThrow(SOLO_INSERCION);
    await expect(
      como('trazabilidad_app', (tx) => tx.$executeRawUnsafe(sentencia, ids[tabla])),
    ).rejects.toThrow(SIN_PERMISO);
  });

  it.each(TABLAS)('la aplicación no borra ni vacía %s', async (tabla) => {
    for (const sentencia of [`DELETE FROM ${tabla} WHERE false`, `TRUNCATE ${tabla} CASCADE`]) {
      await expect(como('trazabilidad_app', (tx) => tx.$executeRawUnsafe(sentencia))).rejects.toThrow(
        SIN_PERMISO,
      );
    }
  });

  it('la aplicación sí lee, inserta y actualiza lo mutable, y añade historial', async () => {
    await como('trazabilidad_app', async (tx) => {
      const { id } = await tarea(tx);
      await tx.tareaIssue.update({ where: { id }, data: { porcentajeReportado: 50 } });
      const exp = await expediente(tx);
      await tx.indicadorDesempeno.create({ data: datosIndicador(exp.id) });
      const alerta = await tx.alertaOperativa.create({ data: datosAlerta() });
      await tx.despachoNotificacion.create({ data: datosDespacho(alerta.id) });
      await tx.indicadorDesempeno.findMany();
      const fuente = { fuente: 'Redmine', ultimoIntento: new Date(), usaRespaldo: false };
      await tx.sincronizacionFuente.create({ data: { ...fuente, resultadoUltimoIntento: 'Exito' } });
      await tx.sincronizacionFuente.update({ where: { fuente: 'Redmine' }, data: { usaRespaldo: true } });
    });
  });

  it('la depuración no tiene permiso sobre las tablas hijas', async () => {
    for (const tabla of TABLAS.filter((t) => !RAICES.includes(t))) {
      await expect(
        como('trazabilidad_depuracion', (tx) => tx.$executeRawUnsafe(`DELETE FROM ${tabla} WHERE false`)),
      ).rejects.toThrow(SIN_PERMISO);
    }
  });
});

describe('antigüedad mínima para borrar', () => {
  const PLAZOS: [string, number][] = [
    ['expediente_trazabilidad', 24],
    ['alerta_operativa', 24],
    ['actividad_codigo', 24],
    ['incidente_soporte', 24],
    ['reporte_trimestral', 24],
    ['indicador_desempeno', 12],
    ['indicador_retorno', 12],
    ['indicador_reporte_calidad', 12],
    ['despacho_notificacion', 24],
  ];
  let casi12: Record<string, string>;
  let casi24: Record<string, string>;
  beforeAll(async () => {
    casi12 = await registrosDe(11);
    casi24 = await registrosDe(23);
  });

  it.each(PLAZOS)('%s no se borra antes de %d meses, lo pida quien lo pida', async (tabla, plazo) => {
    const id = (plazo === 12 ? casi12 : casi24)[tabla];
    await expect(borrar(base.db, tabla, id)).rejects.toThrow(RETENCION);
    const comoDepuracion = como('trazabilidad_depuracion', (tx) => borrar(tx, tabla, id));
    await expect(comoDepuracion).rejects.toThrow(RAICES.includes(tabla) ? RETENCION : SIN_PERMISO);
  });

  it.each(PLAZOS.map(([tabla]) => tabla))('nadie vacía %s', async (tabla) => {
    await expect(base.db.$executeRawUnsafe(`TRUNCATE ${tabla} CASCADE`)).rejects.toThrow(RETENCION);
  });

  it('un cálculo de más de 12 meses sale en cascada con su expediente vencido', async () => {
    const vencidos = await registrosDe(25);
    await borrar(base.db, 'reporte_trimestral', vencidos.reporte_trimestral);
    await borrar(base.db, 'expediente_trazabilidad', vencidos.expediente_trazabilidad);
    await expect(
      base.db.indicadorDesempeno.count({ where: { id: vencidos.indicador_desempeno } }),
    ).resolves.toBe(0);
  });
});

describe('depurar_retencion()', () => {
  const VIGENTE = haceMeses(1);
  const CALCULO_VENCIDO = haceMeses(13);
  const VENCIDO = haceMeses(25);

  /** Expediente vencido con su hito, retorno y cálculo, para variar una cosa cada vez. */
  async function expedienteVencido(calculadoEn = CALCULO_VENCIDO, actualizadoEn = VENCIDO) {
    const { db } = base;
    const exp = await expediente(db, { actualizadoEn });
    const hito = await db.hitoEtapa.create({
      data: datosHito(exp.id, { actualizadoEn: VENCIDO, fechaHoraSalida: VENCIDO }),
    });
    const retorno = await db.retornoFallo.create({
      data: datosRetorno(hito.id, { actualizadoEn: VENCIDO }),
    });
    const indicador = await db.indicadorDesempeno.create({
      data: datosIndicador(exp.id, { creadoEn: calculadoEn }),
    });
    await db.indicadorRetorno.create({
      data: { indicadorId: indicador.id, retornoId: retorno.id, creadoEn: calculadoEn },
    });
    return { exp: exp.id, hito: hito.id, retorno: retorno.id, indicador: indicador.id };
  }

  async function reporteQueCita(indicadorId: string, creadoEn: Date) {
    const { db } = base;
    const reporte = await db.reporteTrimestral.create({
      data: datosReporte((await usuario(db)).id, { creadoEn }),
    });
    await db.reporteIndicador.create({ data: { reporteId: reporte.id, indicadorId } });
    return reporte.id;
  }

  const actividadVencida = (extra: Partial<Prisma.ActividadCodigoUncheckedCreateInput> = {}) =>
    base.db.actividadCodigo.create({ data: datosActividad({ actualizadoEn: VENCIDO, ...extra }) });

  const depurar = () =>
    como('trazabilidad_depuracion', (tx) => tx.$executeRawUnsafe('SELECT depurar_retencion()'));

  const quedan = {
    expedientes: async (id: string) => base.db.expedienteTrazabilidad.count({ where: { id } }),
    reportes: async (id: string) => base.db.reporteTrimestral.count({ where: { id } }),
    alertas: async (id: string) => base.db.alertaOperativa.count({ where: { id } }),
    actividades: async (id: string) => base.db.actividadCodigo.count({ where: { id } }),
    incidentes: async (id: string) => base.db.incidenteSoporte.count({ where: { id } }),
  };

  it('la aplicación no puede ejecutarla', async () => {
    await expect(
      como('trazabilidad_app', (tx) => tx.$executeRawUnsafe('SELECT depurar_retencion()')),
    ).rejects.toThrow(SIN_PERMISO);
  });

  it('borra solo lo vencido y deja lo que un reporte o cálculo vigente cita', async () => {
    const { db } = base;
    // Expedientes: (quedan) 0 o 1.
    const vencido = await expedienteVencido();
    const reciente = await expedienteVencido(CALCULO_VENCIDO, haceMeses(23));
    const conCalculoVigente = await expedienteVencido(VIGENTE);
    const citadoPorReporteVigente = await expedienteVencido();
    const reporteVigente = await reporteQueCita(citadoPorReporteVigente.indicador, VIGENTE);
    const citadoPorReporteVencido = await expedienteVencido();
    const reporteVencido = await reporteQueCita(citadoPorReporteVencido.indicador, VENCIDO);
    const citadoPorOtro = await expedienteVencido();
    const citante = await expedienteVencido(VIGENTE);
    await db.indicadorRetorno.create({
      data: { indicadorId: citante.indicador, retornoId: citadoPorOtro.retorno },
    });
    const conHitoReciente = await expedienteVencido();
    await db.hitoEtapa.create({ data: datosHito(conHitoReciente.exp, { etapaOficial: '4_Despliegue' }) });
    const reemplazo = await expedienteVencido();
    await db.expedienteTrazabilidad.create({
      data: {
        ...(await datosHuerfano()),
        reemplazadoPorId: reemplazo.exp,
      },
    });
    const conTarea = await tarea(db);
    await expediente(db, { tareaIssueId: conTarea.id });

    // Alertas.
    const alertaVencida = await db.alertaOperativa.create({ data: datosAlerta({ emitidaEn: VENCIDO }) });
    await db.despachoNotificacion.create({
      data: datosDespacho(alertaVencida.id, { registradoEn: VENCIDO }),
    });
    const conDespachoVigente = await db.alertaOperativa.create({
      data: datosAlerta({ emitidaEn: VENCIDO }),
    });
    await db.despachoNotificacion.create({
      data: datosDespacho(conDespachoVigente.id, { registradoEn: VIGENTE }),
    });
    const alertaReciente = await db.alertaOperativa.create({
      data: datosAlerta({ emitidaEn: haceMeses(23) }),
    });
    const alertaDelVencido = await db.alertaOperativa.create({
      data: datosAlerta({ emitidaEn: VIGENTE, hitoEtapaId: vencido.hito }),
    });

    // Evidencia.
    // El análisis también se envejece, para que cada actividad se conserve solo por el motivo que se prueba.
    const analisisVencido = async (actividadCodigoId: string) => {
      const { id } = await reporteCalidad(db, actividadCodigoId);
      await db.reporteCalidad.update({ where: { id }, data: { actualizadoEn: VENCIDO } });
      return id;
    };
    const suelta = await actividadVencida();
    await analisisVencido(suelta.id);
    const deTareaConExpediente = await actividadVencida({ tareaIssueId: conTarea.id });
    const citada = await actividadVencida();
    await db.indicadorReporteCalidad.create({
      data: {
        indicadorId: conCalculoVigente.indicador,
        reporteCalidadId: await analisisVencido(citada.id),
      },
    });
    const conAnalisisReciente = await actividadVencida();
    await reporteCalidad(db, conAnalisisReciente.id);
    const sueltaReciente = await actividadVencida({ actualizadoEn: haceMeses(23) });
    const incidenteSuelto = await db.incidenteSoporte.create({
      data: datosIncidente({ actualizadoEn: VENCIDO }),
    });
    const incidenteDeTarea = await db.incidenteSoporte.create({
      data: datosIncidente({ actualizadoEn: VENCIDO, tareaIssueId: conTarea.id }),
    });

    await depurar();

    await expect(quedan.expedientes(vencido.exp)).resolves.toBe(0);
    await expect(quedan.expedientes(citadoPorReporteVencido.exp)).resolves.toBe(0);
    await expect(quedan.reportes(reporteVencido)).resolves.toBe(0);
    for (const conservado of [
      reciente,
      conCalculoVigente,
      citadoPorReporteVigente,
      citadoPorOtro,
      citante,
      conHitoReciente,
      reemplazo,
    ]) {
      await expect(quedan.expedientes(conservado.exp)).resolves.toBe(1);
    }
    await expect(quedan.reportes(reporteVigente)).resolves.toBe(1);

    await expect(quedan.alertas(alertaVencida.id)).resolves.toBe(0);
    await expect(quedan.alertas(conDespachoVigente.id)).resolves.toBe(1);
    await expect(quedan.alertas(alertaReciente.id)).resolves.toBe(1);
    const sinHito = await db.alertaOperativa.findUniqueOrThrow({ where: { id: alertaDelVencido.id } });
    expect(sinHito.hitoEtapaId).toBeNull();

    await expect(quedan.actividades(suelta.id)).resolves.toBe(0);
    await expect(quedan.actividades(deTareaConExpediente.id)).resolves.toBe(1);
    await expect(quedan.actividades(citada.id)).resolves.toBe(1);
    await expect(quedan.actividades(conAnalisisReciente.id)).resolves.toBe(1);
    await expect(quedan.actividades(sueltaReciente.id)).resolves.toBe(1);
    await expect(quedan.incidentes(incidenteSuelto.id)).resolves.toBe(0);
    await expect(quedan.incidentes(incidenteDeTarea.id)).resolves.toBe(1);

    // Repetirla no cambia nada ni falla.
    await depurar();
    await expect(quedan.expedientes(reciente.exp)).resolves.toBe(1);
  });

  /** Expediente sin tarea, recién modificado (como al marcarlo reemplazado). */
  async function datosHuerfano() {
    const { moduloFinancieroId } = await base.db.expedienteTrazabilidad.findFirstOrThrow();
    return {
      moduloFinancieroId,
      codigoExpediente: codigo('EXP'),
      llaveNaturalCompuesta: codigo('rama'),
      estadoSincronizacion: 'TrabajoSinTrazabilidad',
      anonimizadoLopdp: true,
      tieneBrechaEvidencia: false,
    };
  }
});
