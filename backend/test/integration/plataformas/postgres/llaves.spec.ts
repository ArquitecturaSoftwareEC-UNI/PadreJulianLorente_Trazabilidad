import { type BaseDePruebas, crearBaseDePruebas } from '../../apoyo/base-de-datos';
import {
  ANTIGUO,
  ahora,
  codigo,
  datosActividad,
  datosAlerta,
  datosDespacho,
  datosHito,
  datosIncidente,
  datosIndicador,
  datosReporte,
  datosRetorno,
  datosTarea,
  desarrollador,
  expediente,
  historia,
  modulo,
  reporteCalidad,
  tarea,
  usuario,
} from '../../apoyo/ejemplos';

// Llaves naturales, multiplicidades, composiciones y atomicidad de data-model.md (FR-005 a FR-007, D-06 a D-08).
const DUPLICADO = { code: 'P2002' };
const AUN_CITADO = { code: 'P2003' };

let base: BaseDePruebas;
beforeAll(async () => {
  base = await crearBaseDePruebas();
}, 120_000);
afterAll(async () => base.borrar(), 60_000);

/** El primer guardado entra; el mismo dato otra vez se rechaza. */
async function noSeRepite(crear: () => Promise<unknown>) {
  await crear();
  await expect(crear()).rejects.toMatchObject(DUPLICADO);
}

const hitoNuevo = async () => {
  const exp = await expediente(base.db);
  return base.db.hitoEtapa.create({ data: datosHito(exp.id) });
};

describe('llaves naturales', () => {
  it('el módulo no repite código ni nombre', async () => {
    const { db } = base;
    await db.moduloFinanciero.create({ data: { codigoModulo: 'MOD-CRE', nombreCore: 'Credito' } });
    await expect(
      db.moduloFinanciero.create({ data: { codigoModulo: 'MOD-CRE', nombreCore: 'Nomina' } }),
    ).rejects.toMatchObject(DUPLICADO);
    await expect(
      db.moduloFinanciero.create({ data: { codigoModulo: 'MOD-OTRO', nombreCore: 'Credito' } }),
    ).rejects.toMatchObject(DUPLICADO);
  });

  it('proyecto, historia, tarea y desarrollador no repiten su código', async () => {
    const { db } = base;
    const moduloId = (await modulo(db)).id;
    const proyecto = {
      codigoPoa: 'POA-DUP',
      nombreProyecto: 'P',
      prioridadEstrategica: 1,
      moduloFinancieroId: moduloId,
    };
    await noSeRepite(() => db.proyectoPOA.create({ data: proyecto }));
    const { proyectoPoaId } = await historia(db);
    await noSeRepite(() =>
      db.historiaSpec.create({
        data: {
          proyectoPoaId,
          codigoSpec: 'REQ-DUP',
          tipoRequerimiento: 'INI_TI_Iniciativa',
          horasEstimadasBase: 1,
          fechaCompromiso: ANTIGUO,
        },
      }),
    );
    const datos = datosTarea();
    await noSeRepite(() => db.tareaIssue.create({ data: datos }));
    await noSeRepite(() =>
      db.desarrollador.create({
        data: { codigoDesarrollador: 'DEV-DUP', nombreCompleto: 'N', capacidadBaseSemanal: 40 },
      }),
    );
  });

  it('commit, participante, ticket y análisis no se repiten', async () => {
    const { db } = base;
    const datos = datosActividad();
    await noSeRepite(() => db.actividadCodigo.create({ data: datos }));
    const actividad = await db.actividadCodigo.create({ data: datosActividad() });
    const dev = await desarrollador(db);
    const autor = { actividadCodigoId: actividad.id, desarrolladorId: dev.id, rol: 'autor' };
    await noSeRepite(() => db.actividadDesarrollador.create({ data: autor }));
    // La misma persona puede además revisar.
    await db.actividadDesarrollador.create({ data: { ...autor, rol: 'revisor' } });
    const incidente = datosIncidente();
    await noSeRepite(() => db.incidenteSoporte.create({ data: incidente }));
    const analisis = {
      actividadCodigoId: actividad.id,
      codigoAnalisis: 'AN-DUP',
      bugsCriticosAbiertos: 0,
      vulnerabilidadesAbiertas: 0,
      fechaInspeccion: ANTIGUO,
    };
    await noSeRepite(() => db.reporteCalidad.create({ data: analisis }));
  });

  it('el expediente no repite código ni llave natural, tampoco sin tarea', async () => {
    const { db } = base;
    await expediente(db, { codigoExpediente: 'EXP-DUP', llaveNaturalCompuesta: 'glpi:GLPI-9' });
    await expect(expediente(db, { codigoExpediente: 'EXP-DUP' })).rejects.toMatchObject(DUPLICADO);
    await expect(expediente(db, { llaveNaturalCompuesta: 'glpi:GLPI-9' })).rejects.toMatchObject(DUPLICADO);
    // Varios expedientes sin tarea conviven si su llave es distinta.
    await expediente(db, { llaveNaturalCompuesta: 'rama:feature/a' });
    await expediente(db, { llaveNaturalCompuesta: 'rama:feature/b' });
  });

  it('hito, retorno y cálculo no se repiten', async () => {
    const { db } = base;
    const exp = await expediente(db);
    const hito = datosHito(exp.id, { fechaHoraSalida: ahora() });
    await noSeRepite(() => db.hitoEtapa.create({ data: hito }));
    const { id: hitoId } = await db.hitoEtapa.create({
      data: datosHito(exp.id, { etapaOficial: '3_Certificacion' }),
    });
    const retorno = datosRetorno(hitoId);
    await noSeRepite(() => db.retornoFallo.create({ data: retorno }));
    await expect(
      db.retornoFallo.create({ data: datosRetorno(hitoId, { fechaHoraRetorno: ANTIGUO }) }),
    ).rejects.toMatchObject(DUPLICADO);
    const indicador = datosIndicador(exp.id);
    await noSeRepite(() => db.indicadorDesempeno.create({ data: indicador }));
    await expect(
      db.indicadorDesempeno.create({
        data: datosIndicador(exp.id, { huellaInmutable: indicador.huellaInmutable }),
      }),
    ).rejects.toMatchObject(DUPLICADO);
  });

  it('las parejas de las tablas de unión no se repiten', async () => {
    const { db } = base;
    const hito = await hitoNuevo();
    const retorno = await db.retornoFallo.create({ data: datosRetorno(hito.id) });
    const actividad = await db.actividadCodigo.create({ data: datosActividad() });
    const analisis = await reporteCalidad(db, actividad.id);
    const indicador = await db.indicadorDesempeno.create({ data: datosIndicador(hito.expedienteId) });
    await noSeRepite(() =>
      db.indicadorRetorno.create({ data: { indicadorId: indicador.id, retornoId: retorno.id } }),
    );
    await noSeRepite(() =>
      db.indicadorReporteCalidad.create({
        data: { indicadorId: indicador.id, reporteCalidadId: analisis.id },
      }),
    );
    const reporte = await db.reporteTrimestral.create({ data: datosReporte((await usuario(db)).id) });
    await noSeRepite(() =>
      db.reporteIndicador.create({ data: { reporteId: reporte.id, indicadorId: indicador.id } }),
    );
  });

  it('alerta, despacho, usuario y reporte no repiten su código', async () => {
    const { db } = base;
    const alerta = datosAlerta();
    await noSeRepite(() => db.alertaOperativa.create({ data: alerta }));
    const { id } = await db.alertaOperativa.create({ data: datosAlerta() });
    const despacho = datosDespacho(id);
    await noSeRepite(() => db.despachoNotificacion.create({ data: despacho }));
    await noSeRepite(() =>
      db.usuarioGestion.create({
        data: { usuarioInstitucional: 'pmo-dup', rolAutorizado: 'PMO' },
      }),
    );
    const reporte = datosReporte((await usuario(db)).id);
    await noSeRepite(() => db.reporteTrimestral.create({ data: reporte }));
  });
});

describe('multiplicidades y composiciones', () => {
  it('hay un solo expediente por tarea', async () => {
    const { id } = await tarea(base.db);
    await expediente(base.db, { tareaIssueId: id });
    await expect(expediente(base.db, { tareaIssueId: id })).rejects.toMatchObject(DUPLICADO);
  });

  it('solo hay un hito abierto por expediente y cada visita es un hito nuevo (D-07)', async () => {
    const { db } = base;
    const exp = await expediente(db);
    const abierto = await db.hitoEtapa.create({
      data: datosHito(exp.id, { etapaOficial: '3_Certificacion' }),
    });
    await expect(db.hitoEtapa.create({ data: datosHito(exp.id) })).rejects.toMatchObject(DUPLICADO);
    await db.hitoEtapa.update({ where: { id: abierto.id }, data: { fechaHoraSalida: ahora() } });
    await db.hitoEtapa.create({
      data: datosHito(exp.id, { etapaOficial: '3_Certificacion', fechaHoraIngreso: ahora() }),
    });
    expect(await db.hitoEtapa.count({ where: { expedienteId: exp.id } })).toBe(2);
  });

  it('borrar un expediente arrastra hitos, retornos, cálculos y uniones; la alerta queda sin hito', async () => {
    const { db } = base;
    const exp = await expediente(db, { actualizadoEn: ANTIGUO });
    const hito = await db.hitoEtapa.create({ data: datosHito(exp.id) });
    const retorno = await db.retornoFallo.create({ data: datosRetorno(hito.id) });
    const actividad = await db.actividadCodigo.create({ data: datosActividad() });
    const analisis = await reporteCalidad(db, actividad.id);
    const indicador = await db.indicadorDesempeno.create({
      data: datosIndicador(exp.id, { creadoEn: ANTIGUO }),
    });
    await db.indicadorRetorno.create({
      data: { indicadorId: indicador.id, retornoId: retorno.id, creadoEn: ANTIGUO },
    });
    await db.indicadorReporteCalidad.create({
      data: { indicadorId: indicador.id, reporteCalidadId: analisis.id, creadoEn: ANTIGUO },
    });
    const alerta = await db.alertaOperativa.create({ data: datosAlerta({ hitoEtapaId: hito.id }) });

    await db.expedienteTrazabilidad.delete({ where: { id: exp.id } });

    expect(await db.hitoEtapa.count({ where: { expedienteId: exp.id } })).toBe(0);
    expect(await db.retornoFallo.count({ where: { id: retorno.id } })).toBe(0);
    expect(await db.indicadorDesempeno.count({ where: { expedienteId: exp.id } })).toBe(0);
    expect(await db.indicadorRetorno.count({ where: { indicadorId: indicador.id } })).toBe(0);
    expect(await db.indicadorReporteCalidad.count({ where: { indicadorId: indicador.id } })).toBe(0);
    expect(await db.reporteCalidad.count({ where: { id: analisis.id } })).toBe(1);
    const sinHito = await db.alertaOperativa.findUniqueOrThrow({ where: { id: alerta.id } });
    expect(sinHito.hitoEtapaId).toBeNull();
  });

  it('la evidencia, la alerta, el reporte y el proyecto arrastran a lo que componen', async () => {
    const { db } = base;
    const actividad = await db.actividadCodigo.create({
      data: datosActividad({ actualizadoEn: ANTIGUO }),
    });
    await reporteCalidad(db, actividad.id);
    await db.actividadDesarrollador.create({
      data: {
        actividadCodigoId: actividad.id,
        desarrolladorId: (await desarrollador(db)).id,
        rol: 'autor',
      },
    });
    await db.actividadCodigo.delete({ where: { id: actividad.id } });
    expect(await db.reporteCalidad.count({ where: { actividadCodigoId: actividad.id } })).toBe(0);
    expect(await db.actividadDesarrollador.count({ where: { actividadCodigoId: actividad.id } })).toBe(0);

    const alerta = await db.alertaOperativa.create({ data: datosAlerta({ emitidaEn: ANTIGUO }) });
    await db.despachoNotificacion.create({
      data: datosDespacho(alerta.id, { registradoEn: ANTIGUO }),
    });
    await db.alertaOperativa.delete({ where: { id: alerta.id } });
    expect(await db.despachoNotificacion.count({ where: { alertaId: alerta.id } })).toBe(0);

    const spec = await historia(db);
    const { id } = await tarea(db, { historiaSpecId: spec.id });
    await db.proyectoPOA.delete({ where: { id: spec.proyectoPoaId } });
    expect(await db.historiaSpec.count({ where: { id: spec.id } })).toBe(0);
    expect((await db.tareaIssue.findUniqueOrThrow({ where: { id } })).historiaSpecId).toBeNull();
  });

  it('no se borra un retorno, un análisis ni un cálculo que otro registro vigente cita', async () => {
    const { db } = base;
    const origen = await expediente(db, { actualizadoEn: ANTIGUO });
    const hito = await db.hitoEtapa.create({ data: datosHito(origen.id) });
    const retorno = await db.retornoFallo.create({ data: datosRetorno(hito.id) });
    const actividad = await db.actividadCodigo.create({
      data: datosActividad({ actualizadoEn: ANTIGUO }),
    });
    const analisis = await reporteCalidad(db, actividad.id);
    const citante = await expediente(db, { actualizadoEn: ANTIGUO });
    const indicador = await db.indicadorDesempeno.create({
      data: datosIndicador(citante.id, { creadoEn: ANTIGUO }),
    });
    await db.indicadorRetorno.create({
      data: { indicadorId: indicador.id, retornoId: retorno.id, creadoEn: ANTIGUO },
    });
    await db.indicadorReporteCalidad.create({
      data: { indicadorId: indicador.id, reporteCalidadId: analisis.id, creadoEn: ANTIGUO },
    });
    const reporte = await db.reporteTrimestral.create({
      data: datosReporte((await usuario(db)).id, { creadoEn: ANTIGUO }),
    });
    await db.reporteIndicador.create({ data: { reporteId: reporte.id, indicadorId: indicador.id } });

    await expect(db.expedienteTrazabilidad.delete({ where: { id: origen.id } })).rejects.toMatchObject(
      AUN_CITADO,
    );
    await expect(db.actividadCodigo.delete({ where: { id: actividad.id } })).rejects.toMatchObject(
      AUN_CITADO,
    );
    await expect(db.expedienteTrazabilidad.delete({ where: { id: citante.id } })).rejects.toMatchObject(
      AUN_CITADO,
    );

    await db.reporteTrimestral.delete({ where: { id: reporte.id } });
    expect(await db.reporteIndicador.count({ where: { reporteId: reporte.id } })).toBe(0);
    await db.expedienteTrazabilidad.delete({ where: { id: citante.id } });
  });

  it('el trabajo sin tarea que recibe una queda reemplazado y su evidencia pasa a la tarea', async () => {
    const { db } = base;
    const huerfano = await expediente(db, { llaveNaturalCompuesta: 'rama:feature/c' });
    const actividad = await db.actividadCodigo.create({
      data: datosActividad({ expedienteId: huerfano.id }),
    });
    const { id: tareaIssueId } = await tarea(db);
    const definitivo = await expediente(db, { tareaIssueId });
    await db.actividadCodigo.update({
      where: { id: actividad.id },
      data: { tareaIssueId, expedienteId: null },
    });
    const reemplazado = await db.expedienteTrazabilidad.update({
      where: { id: huerfano.id },
      data: { reemplazadoPorId: definitivo.id },
    });
    expect(reemplazado.reemplazadoPorId).toBe(definitivo.id);
  });
});

describe('lote todo o nada (FR-007, flujo 8a)', () => {
  it('un conflicto en cualquier registro revierte el lote entero', async () => {
    const { db } = base;
    const vigente = await tarea(db);
    const antes = [await db.tareaIssue.count(), await db.desarrollador.count()];
    await expect(
      db.$transaction(async (tx) => {
        await desarrollador(tx);
        await tarea(tx);
        await tx.tareaIssue.create({ data: datosTarea({ codigoIssue: vigente.codigoIssue }) });
      }),
    ).rejects.toMatchObject(DUPLICADO);
    expect([await db.tareaIssue.count(), await db.desarrollador.count()]).toEqual(antes);
  });

  it('dos tickets en una tarea, un ticket sin responsable y un commit sin tipo se guardan (D-08)', async () => {
    const { db } = base;
    const creado = await db.$transaction(async (tx) => {
      const { id } = await tarea(tx);
      const { id: desarrolladorId } = await desarrollador(tx);
      await tx.incidenteSoporte.create({ data: datosIncidente({ tareaIssueId: id, desarrolladorId }) });
      await tx.incidenteSoporte.create({ data: datosIncidente({ tareaIssueId: id }) });
      await tx.actividadCodigo.create({
        data: datosActividad({ tareaIssueId: id, tipoCommit: null, hashCommit: codigo('sin-tipo') }),
      });
      return id;
    });
    const guardada = await db.tareaIssue.findUniqueOrThrow({
      where: { id: creado },
      include: { incidentes: true, actividades: true },
    });
    expect(guardada.incidentes).toHaveLength(2);
    expect(guardada.incidentes.filter((i) => i.desarrolladorId === null)).toHaveLength(1);
    expect(guardada.actividades.map((a) => a.tipoCommit)).toEqual([null]);
  });
});
