import { crearUsuarioAplicacion, USUARIO_APLICACION } from '../../../../src/plataformas/postgres/preparar';
import { FECHA_REFERENCIA } from '../../../../src/plataformas/postgres/semilla/casos';
import { leerVolumen, sembrar } from '../../../../src/plataformas/postgres/semilla/sembrar';
import { type BaseDePruebas, crearBaseDePruebas, variable } from '../../apoyo/base-de-datos';

// FR-015 y FR-016: la semilla trae cada caso, se puede repetir y nunca se carga en producción.
let base: BaseDePruebas;
let url: string;

beforeAll(async () => {
  base = await crearBaseDePruebas();
  const clave = variable('CLAVE_BASE_DATOS_APLICACION');
  await crearUsuarioAplicacion(base.url, clave);
  // Con el usuario de la aplicación, como la orden real.
  const comoAplicacion = new URL(base.url);
  comoAplicacion.username = USUARIO_APLICACION;
  comoAplicacion.password = encodeURIComponent(clave);
  url = comoAplicacion.toString();
}, 120_000);
afterAll(async () => base.borrar(), 60_000);

/** Filas de cada tabla. */
async function conteos(): Promise<Record<string, number>> {
  const tablas = await base.db.$queryRaw<{ tabla: string }[]>`
    SELECT table_name::text AS tabla FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name <> '_prisma_migrations' ORDER BY 1`;
  const resultado: Record<string, number> = {};
  for (const { tabla } of tablas) {
    const [{ filas }] = await base.db.$queryRawUnsafe<{ filas: number }[]>(
      `SELECT count(*)::int AS filas FROM ${tabla}`,
    );
    resultado[tabla] = filas;
  }
  return resultado;
}

/** Días de lunes a viernes después del ingreso y hasta la fecha de referencia. */
function diasHabiles(ingreso: Date): number {
  let dias = 0;
  const dia = new Date(ingreso.toISOString().slice(0, 10));
  const fin = new Date(FECHA_REFERENCIA);
  while (dia < fin) {
    dia.setUTCDate(dia.getUTCDate() + 1);
    if (dia.getUTCDay() % 6 !== 0) dias++;
  }
  return dias;
}

describe('guardas de la semilla', () => {
  it.each(['produccion', undefined, 'otro'])('con ENTORNO=%s no escribe nada', async (entorno) => {
    await expect(sembrar({ url, entorno })).rejects.toThrow(/ENTORNO/);
    expect(Object.values(await conteos()).every((filas) => filas === 0)).toBe(true);
  });

  it('lee «--volumen N» y rechaza lo que no sea un entero positivo', () => {
    expect(leerVolumen([])).toBe(0);
    expect(leerVolumen(['--volumen', '5000'])).toBe(5000);
    for (const mal of [['--volumen'], ['--volumen', '-1'], ['--volumen', 'mil'], ['--otra']]) {
      expect(() => leerVolumen(mal)).toThrow(/--volumen/);
    }
  });
});

describe('casos de FR-015', () => {
  let primera: Record<string, number>;
  beforeAll(async () => {
    await sembrar({ url, entorno: 'pruebas' });
    primera = await conteos();
  }, 120_000);

  it('repetirla no duplica nada', async () => {
    await sembrar({ url, entorno: 'pruebas' });
    await expect(conteos()).resolves.toEqual(primera);
  });

  it('los 6 módulos, las 5 etapas y las 3 complejidades, con una tarea sin ella', async () => {
    const { db } = base;
    expect((await db.moduloFinanciero.findMany()).map((m) => m.nombreCore).sort()).toEqual([
      'Antifraude',
      'CanalesElectronicos',
      'Credito',
      'FitSwitch',
      'Nomina',
      'SWI',
    ]);
    const tareas = await db.tareaIssue.findMany();
    expect(new Set(tareas.map((t) => t.etapaActual)).size).toBe(5);
    expect(new Set(tareas.map((t) => t.complejidad))).toEqual(
      new Set(['Baja_2pts', 'Media_5pts', 'Alta_13pts', null]),
    );
  });

  it.each([
    [29, 'Verde_Disponible'],
    [30, 'Amarillo_CargaOptima'],
    [40, 'Amarillo_CargaOptima'],
    [41, 'Rojo_Sobreasignado'],
  ])('una carga de %d h cuyos datos de origen suman lo mismo', async (horas, semaforo) => {
    const persona = await base.db.desarrollador.findFirstOrThrow({
      where: { horasEfectivasSemana: horas },
      include: { tareas: true, incidentes: true, actividades: { include: { actividad: true } } },
    });
    expect(persona.semaforo).toBe(semaforo);
    // RF-002 y RF-003: tareas en Análisis o Desarrollo, soporte activo y revisiones pendientes (D-09).
    const enCurso = persona.tareas
      .filter((t) => ['1_Analisis', '2_Desarrollo'].includes(t.etapaActual))
      .map((t) => Number(t.horasEstimadas));
    expect(enCurso.length).toBeGreaterThan(0);
    const soporte = persona.incidentes
      .filter((i) => i.activo)
      .map((i) => Number(i.horasEstimadasManual ?? (i.esCriticoCoreFinanciero ? 8 : 4)));
    const revisiones = persona.actividades.filter(
      (p) => p.rol === 'revisor' && p.actividad.revisionPendiente,
    );
    expect([...enCurso, ...soporte].reduce((suma, h) => suma + h, 0) + 2 * revisiones.length).toBe(horas);
  });

  it('avances de 25 % y 26 % sin evidencia: solo el de 26 % tiene brecha', async () => {
    for (const [porcentaje, brecha] of [
      [25, false],
      [26, true],
    ] as const) {
      const tarea = await base.db.tareaIssue.findFirstOrThrow({
        where: { porcentajeReportado: porcentaje, actividades: { none: {} } },
        include: { expediente: true },
      });
      expect(tarea.expediente?.tieneBrechaEvidencia).toBe(brecha);
    }
  });

  it('un 100 % sin fusión aprobada, con brecha', async () => {
    const tarea = await base.db.tareaIssue.findFirstOrThrow({
      where: {
        porcentajeReportado: 100,
        actividades: { some: {}, every: { mrAprobado: false } },
      },
      include: { expediente: true },
    });
    expect(tarea.expediente?.tieneBrechaEvidencia).toBe(true);
  });

  it('trabajo en código e incidente sin tarea, cada uno con su expediente', async () => {
    const actividad = await base.db.actividadCodigo.findFirstOrThrow({
      where: { tareaIssueId: null },
      include: { expediente: true },
    });
    expect(actividad.expediente).toMatchObject({
      tareaIssueId: null,
      estadoSincronizacion: 'TrabajoSinTrazabilidad',
      llaveNaturalCompuesta: `rama:${actividad.ramaActiva}`,
    });
    const incidentes = await base.db.incidenteSoporte.findMany({
      where: { tareaIssueId: null },
      include: { expediente: true },
    });
    expect(incidentes.length).toBeGreaterThan(0);
    for (const incidente of incidentes) {
      expect(incidente.expediente?.llaveNaturalCompuesta).toBe(`glpi:${incidente.codigoGlpi}`);
    }
    expect(new Set(incidentes.map((i) => i.esCriticoCoreFinanciero))).toEqual(new Set([true, false]));
  });

  it('un retorno, un autor distinto del asignado y una sincronización parcial', async () => {
    const { db } = base;
    await expect(db.retornoFallo.count()).resolves.toBeGreaterThan(0);
    const autorias = await db.actividadDesarrollador.findMany({
      where: { rol: 'autor', actividad: { tareaIssueId: { not: null } } },
      include: { actividad: { include: { tarea: true } } },
    });
    expect(autorias.some((a) => a.desarrolladorId !== a.actividad.tarea?.desarrolladorAsignadoId)).toBe(true);
    await expect(
      db.expedienteTrazabilidad.count({ where: { estadoSincronizacion: 'SincronizacionParcialSnapshot' } }),
    ).resolves.toBeGreaterThan(0);
  });

  it('permanencias de 5 y 6 días hábiles en Certificación', async () => {
    const abiertos = await base.db.hitoEtapa.findMany({
      where: { etapaOficial: '3_Certificacion', fechaHoraSalida: null },
    });
    expect(abiertos.map((h) => Number(h.diasHabilesPermanencia)).sort()).toEqual([5, 6]);
    for (const hito of abiertos) {
      expect(diasHabiles(hito.fechaHoraIngreso)).toBe(Number(hito.diasHabilesPermanencia));
    }
  });

  it('los datos que el origen puede no traer: sin horas, sin fecha y una solicitud cerrada', async () => {
    const { db } = base;
    const activas = await db.tareaIssue.findMany({
      where: { etapaActual: { in: ['1_Analisis', '2_Desarrollo'] }, horasEstimadas: null },
    });
    expect(activas.length).toBeGreaterThan(0);
    await expect(
      db.historiaSpec.count({ where: { horasEstimadasBase: null, fechaCompromiso: null } }),
    ).resolves.toBeGreaterThan(0);
    await expect(
      db.tareaIssue.count({ where: { predecesoras: { isEmpty: false } } }),
    ).resolves.toBeGreaterThan(0);
    await expect(
      db.actividadCodigo.count({
        where: { codigoMergeRequest: { not: null }, mrAprobado: false, revisionPendiente: false },
      }),
    ).resolves.toBeGreaterThan(0);
  });

  it('asuntos, repositorios y enlaces ficticios', async () => {
    const { db } = base;
    const casos = { codigoIssue: { not: { startsWith: '#V' } } };
    const filas = [
      ...(await db.proyectoPOA.findMany({ where: { codigoPoa: { not: { contains: 'VOL' } } } })),
      ...(await db.historiaSpec.findMany({ where: { codigoSpec: { not: { contains: 'VOL' } } } })),
      ...(await db.tareaIssue.findMany({ where: casos })),
      ...(await db.incidenteSoporte.findMany()),
      ...(await db.actividadCodigo.findMany()),
      ...(await db.reporteCalidad.findMany()),
    ];
    for (const fila of filas) expect(fila.enlaceOrigen).toMatch(/^https:\/\/[a-z]+\.example\//);
    const textos = [
      ...(await db.tareaIssue.findMany({ where: casos })).map((t) => t.asunto),
      ...(await db.incidenteSoporte.findMany()).map((i) => i.asunto),
      ...(await db.actividadCodigo.findMany()).map((a) => a.repositorio),
    ];
    expect(textos).not.toContain(null);
  });

  it('las 4 fuentes con su sincronización, una de ellas con respaldo', async () => {
    const filas = await base.db.sincronizacionFuente.findMany();
    expect(filas.map((f) => f.fuente).sort()).toEqual(['GLPI', 'GitLab', 'Redmine', 'SonarQube']);
    const conRespaldo = filas.filter((f) => f.usaRespaldo);
    expect(conRespaldo).toHaveLength(1);
    expect(conRespaldo[0].resultadoUltimoIntento).not.toBe('Exito');
    expect(conRespaldo[0].ultimaConsolidacion!.getTime()).toBeLessThan(
      conRespaldo[0].ultimoIntento.getTime(),
    );
  });

  it('las alertas traen criticidad y alguna, módulo', async () => {
    const todas = await base.db.alertaOperativa.findMany();
    expect(new Set(todas.map((a) => a.criticidad))).toEqual(new Set(['Critica', 'Alta', 'Media']));
    expect(todas.filter((a) => a.moduloFinancieroId !== null).length).toBeGreaterThan(0);
  });

  it('alertas en sus 4 estados', async () => {
    const alertas = await base.db.alertaOperativa.findMany();
    expect(new Set(alertas.map((a) => a.estado))).toEqual(
      new Set(['Emitida', 'EnSeguimiento', 'Atendida', 'Suprimida24h']),
    );
    // RF-006: el mensaje habla claro, sin enumeraciones ni códigos.
    for (const alerta of alertas) {
      expect(alerta.mensajeEjecutivoClaro).not.toMatch(/_|#|\b(RF|CU|DEV|EXP)\b|Mayor\d/);
    }
  });

  it('el caso de control de eficiencia con sus entradas exactas (D-01: 97)', async () => {
    const indicador = await base.db.indicadorDesempeno.findFirstOrThrow({
      where: { puntajeEficiencia: 97 },
      include: {
        expediente: { include: { tarea: true } },
        retornos: true,
        reportesCalidad: { include: { reporteCalidad: true } },
      },
    });
    expect(indicador.versionFormula).toBe('D-01');
    expect(indicador.entradas).toEqual({
      avanceRealVerificado: 100,
      avancePlanificadoALaFecha: 100,
      retornos: 1,
      bugsCriticos: 0,
      vulnerabilidades: 0,
    });
    expect(Number(indicador.expediente.tarea?.avanceRealVerificado)).toBe(100);
    expect(indicador.retornos).toHaveLength(1);
    expect(indicador.reportesCalidad).toHaveLength(1);
    expect(indicador.reportesCalidad[0].reporteCalidad).toMatchObject({
      bugsCriticosAbiertos: 0,
      vulnerabilidadesAbiertas: 0,
    });
  });
});

describe('volumen (FR-016)', () => {
  it('añade 5.000 expedientes ficticios y repetirlo no duplica', async () => {
    const antes = await conteos();
    await sembrar({ url, entorno: 'local', volumen: 5000 });
    const despues = await conteos();
    expect(despues.expediente_trazabilidad).toBe(antes.expediente_trazabilidad + 5000);
    expect(despues.tarea_issue).toBe(antes.tarea_issue + 5000);
    expect(despues.hito_etapa).toBe(antes.hito_etapa + 5000);
    await sembrar({ url, entorno: 'local', volumen: 5000 });
    await expect(conteos()).resolves.toEqual(despues);
    // Las cargas de los casos límite siguen exactas: el volumen usa sus propias personas.
    await expect(
      base.db.incidenteSoporte.count({
        where: { desarrollador: { codigoDesarrollador: { startsWith: 'DEV-VOL' } } },
      }),
    ).resolves.toBe(0);
  }, 300_000);
});
