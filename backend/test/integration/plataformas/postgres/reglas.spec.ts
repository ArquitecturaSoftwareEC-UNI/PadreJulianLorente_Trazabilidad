import {
  CanalNotificacion,
  EstadoAlerta,
  MotivoAlerta,
} from '../../../../src/dominios/alertas-gobierno-pmo/enumeraciones';
import { NivelSemaforo, TipoCommit } from '../../../../src/dominios/ejecucion-tecnica/enumeraciones';
import {
  EtapaOficial,
  ModuloCoreFinanciero,
  NivelComplejidad,
  TipoEspecificacion,
} from '../../../../src/dominios/planificacion-poa/enumeraciones';
import { EstadoSincronizacion } from '../../../../src/dominios/trazabilidad-metricas/enumeraciones';
import { type BaseDePruebas, crearBaseDePruebas } from '../../apoyo/base-de-datos';
import {
  ANTIGUO,
  ahora,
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
  reporteCalidad,
  tarea,
  usuario,
} from '../../apoyo/ejemplos';

// Reglas de data-model.md que la base rechaza (FR-008, FR-010).
const DE_ENUMERACION: [string, string[]][] = [
  ['modulo_financiero_nombre_core', Object.values(ModuloCoreFinanciero)],
  ['historia_spec_tipo_requerimiento', Object.values(TipoEspecificacion)],
  ['tarea_issue_complejidad', Object.values(NivelComplejidad)],
  ['tarea_issue_etapa_actual', Object.values(EtapaOficial)],
  ['desarrollador_semaforo', Object.values(NivelSemaforo)],
  ['actividad_codigo_tipo_commit', Object.values(TipoCommit)],
  ['expediente_trazabilidad_estado_sincronizacion', Object.values(EstadoSincronizacion)],
  ['hito_etapa_etapa_oficial', Object.values(EtapaOficial)],
  ['retorno_fallo_etapa_origen_rechazo', Object.values(EtapaOficial)],
  ['alerta_operativa_motivo', Object.values(MotivoAlerta)],
  ['alerta_operativa_estado', Object.values(EstadoAlerta)],
  ['despacho_notificacion_canal', Object.values(CanalNotificacion)],
  ['actividad_desarrollador_rol', ['autor', 'revisor']],
  [
    'despacho_notificacion_resultado_entrega',
    ['Enviada', 'ConmutadaACorreo', 'Suprimida24h', 'EntregaFallida'],
  ],
  ['usuario_gestion_rol_autorizado', ['Jefe de Desarrollo', 'PMO']],
  ['alerta_operativa_criticidad', ['Critica', 'Alta', 'Media']],
  ['sincronizacion_fuente_fuente', ['Redmine', 'GLPI', 'GitLab', 'SonarQube']],
  [
    'sincronizacion_fuente_resultado_ultimo_intento',
    ['Exito', 'EsperaAgotada', 'Indisponible', 'CredencialRechazada', 'RespuestaInvalida'],
  ],
];

let base: BaseDePruebas;
beforeAll(async () => {
  base = await crearBaseDePruebas();
}, 120_000);
afterAll(async () => base.borrar(), 60_000);

const rechazadoPor = (regla: string) => new RegExp(`${regla}_check`);

describe('enumeraciones', () => {
  it.each(DE_ENUMERACION)('%s admite exactamente los valores del dominio', async (regla, valores) => {
    const [fila] = await base.db.$queryRaw<{ definicion: string }[]>`
      SELECT pg_get_constraintdef(oid) AS definicion FROM pg_constraint WHERE conname = ${`${regla}_check`}`;
    const admitidos = [...fila.definicion.matchAll(/'([^']+)'/g)].map(([, valor]) => valor);
    expect(admitidos.sort()).toEqual([...valores].sort());
  });

  it('rechaza un valor fuera de la enumeración', async () => {
    const datos = datosTarea({ etapaActual: 'Pruebas' });
    await expect(base.db.tareaIssue.create({ data: datos })).rejects.toThrow(
      rechazadoPor('tarea_issue_etapa_actual'),
    );
  });
});

describe('rangos', () => {
  it('las horas estimadas son mayores que cero', async () => {
    const spec = await historia(base.db);
    const datos = { ...spec, id: undefined, codigoSpec: 'REQ-HORAS' };
    await expect(base.db.historiaSpec.create({ data: { ...datos, horasEstimadasBase: 0 } })).rejects.toThrow(
      rechazadoPor('historia_spec_horas_estimadas_base'),
    );
    await base.db.historiaSpec.create({ data: { ...datos, horasEstimadasBase: 0.5 } });
    await expect(
      base.db.incidenteSoporte.create({ data: datosIncidente({ horasEstimadasManual: 0 }) }),
    ).rejects.toThrow(rechazadoPor('incidente_soporte_horas_estimadas_manual'));
  });

  it('lo que el origen no trae queda vacío; las horas de una tarea admiten 0, no negativas (D-09)', async () => {
    const { db } = base;
    const sinDatos = await tarea(db, { complejidad: null, horasEstimadas: 0 });
    expect(sinDatos).toMatchObject({ complejidad: null, predecesoras: [], fechaInicio: null });
    await expect(db.tareaIssue.create({ data: datosTarea({ horasEstimadas: -1 }) })).rejects.toThrow(
      rechazadoPor('tarea_issue_horas_estimadas'),
    );
    const spec = await historia(db);
    await db.historiaSpec.update({
      where: { id: spec.id },
      data: { horasEstimadasBase: null, fechaCompromiso: null },
    });
  });

  it.each([-1, 101])('un porcentaje de %d se rechaza', async (valor) => {
    const { db } = base;
    await expect(db.tareaIssue.create({ data: datosTarea({ porcentajeReportado: valor }) })).rejects.toThrow(
      rechazadoPor('tarea_issue_porcentaje_reportado'),
    );
    await expect(db.tareaIssue.create({ data: datosTarea({ avanceRealVerificado: valor }) })).rejects.toThrow(
      rechazadoPor('tarea_issue_avance_real_verificado'),
    );
    const spec = await historia(db);
    await expect(
      db.historiaSpec.update({ where: { id: spec.id }, data: { porcentajeCumplimiento: valor } }),
    ).rejects.toThrow(rechazadoPor('historia_spec_porcentaje_cumplimiento'));
    const exp = await expediente(db);
    await expect(
      db.indicadorDesempeno.create({ data: datosIndicador(exp.id, { puntajeEficiencia: valor }) }),
    ).rejects.toThrow(rechazadoPor('indicador_desempeno_puntaje_eficiencia'));
    await expect(
      db.reporteTrimestral.create({
        data: datosReporte((await usuario(db)).id, { porcentajeCumplimiento: valor }),
      }),
    ).rejects.toThrow(rechazadoPor('reporte_trimestral_porcentaje_cumplimiento'));
  });

  it('los extremos 0 y 100 se admiten', async () => {
    await tarea(base.db, { porcentajeReportado: 0, avanceRealVerificado: 100 });
    await tarea(base.db, { porcentajeReportado: 100, avanceRealVerificado: 0 });
  });

  it('los conteos no son negativos', async () => {
    const { db } = base;
    const actividad = await db.actividadCodigo.create({ data: datosActividad() });
    const analisis = await reporteCalidad(db, actividad.id);
    for (const columna of ['bugsCriticosAbiertos', 'vulnerabilidadesAbiertas'] as const) {
      await expect(
        db.reporteCalidad.update({ where: { id: analisis.id }, data: { [columna]: -1 } }),
      ).rejects.toThrow(/reporte_calidad_(bugs_criticos_abiertos|vulnerabilidades_abiertas)_check/);
    }
    await expect(
      db.reporteTrimestral.create({
        data: datosReporte((await usuario(db)).id, { totalIncidentesGlpi: -1 }),
      }),
    ).rejects.toThrow(rechazadoPor('reporte_trimestral_conteos'));
    const exp = await expediente(db);
    await expect(
      db.hitoEtapa.create({ data: datosHito(exp.id, { diasHabilesPermanencia: -1 }) }),
    ).rejects.toThrow(rechazadoPor('hito_etapa_dias_habiles_permanencia'));
  });

  it('las constantes del diccionario: capacidad de 40 horas, pesos que suman 100 y descuento', async () => {
    const { db } = base;
    const dev = await desarrollador(db);
    await expect(
      db.desarrollador.update({ where: { id: dev.id }, data: { capacidadBaseSemanal: 30 } }),
    ).rejects.toThrow(rechazadoPor('desarrollador_capacidad_base_semanal'));
    const exp = await expediente(db);
    await expect(
      db.indicadorDesempeno.create({ data: datosIndicador(exp.id, { pesoAvanceReal: 80 }) }),
    ).rejects.toThrow(rechazadoPor('indicador_desempeno_pesos'));
    await expect(
      db.indicadorDesempeno.create({
        data: datosIndicador(exp.id, { pesoAvanceReal: 110, pesoCalidadTecnica: -10 }),
      }),
    ).rejects.toThrow(/indicador_desempeno_peso_(avance_real|calidad_tecnica)_check/);
    const hito = await db.hitoEtapa.create({ data: datosHito(exp.id) });
    await expect(
      db.retornoFallo.create({ data: datosRetorno(hito.id, { penalizacionCalidad: 10 }) }),
    ).rejects.toThrow(rechazadoPor('retorno_fallo_penalizacion_calidad'));
  });

  it('un hito no sale antes de entrar', async () => {
    const exp = await expediente(base.db);
    await expect(
      base.db.hitoEtapa.create({
        data: datosHito(exp.id, { fechaHoraSalida: new Date(ANTIGUO.getTime() - 1) }),
      }),
    ).rejects.toThrow(rechazadoPor('hito_etapa_fecha_hora_salida'));
    await base.db.hitoEtapa.create({ data: datosHito(exp.id, { fechaHoraSalida: ANTIGUO }) });
  });
});

describe('privacidad y coherencia', () => {
  it('un expediente sin anonimizar no se guarda (FR-011, flujo 3a)', async () => {
    await expect(expediente(base.db, { anonimizadoLopdp: false })).rejects.toThrow(
      rechazadoPor('expediente_trazabilidad_anonimizado_lopdp'),
    );
  });

  it('solo un expediente sin tarea puede estar reemplazado, y nunca por sí mismo', async () => {
    const { db } = base;
    const destino = await expediente(db);
    const conTarea = await expediente(db, { tareaIssueId: (await tarea(db)).id });
    const huerfano = await expediente(db);
    const reemplazar = (id: string, reemplazadoPorId: string) =>
      db.expedienteTrazabilidad.update({ where: { id }, data: { reemplazadoPorId } });
    const regla = rechazadoPor('expediente_trazabilidad_reemplazado_por_id');
    await expect(reemplazar(conTarea.id, destino.id)).rejects.toThrow(regla);
    await expect(reemplazar(huerfano.id, huerfano.id)).rejects.toThrow(regla);
    await reemplazar(huerfano.id, conTarea.id);
  });

  it('la evidencia no tiene tarea y expediente a la vez', async () => {
    const { db } = base;
    const { id: tareaIssueId } = await tarea(db);
    const { id: expedienteId } = await expediente(db);
    await expect(
      db.actividadCodigo.create({ data: datosActividad({ tareaIssueId, expedienteId }) }),
    ).rejects.toThrow(rechazadoPor('actividad_codigo_expediente_id'));
    await expect(
      db.incidenteSoporte.create({ data: datosIncidente({ tareaIssueId, expedienteId }) }),
    ).rejects.toThrow(rechazadoPor('incidente_soporte_expediente_id'));
  });

  it('en una alerta, quién la gestionó y cuándo van juntos', async () => {
    const { db } = base;
    const { id: gestionadaPorId } = await usuario(db);
    const regla = rechazadoPor('alerta_operativa_gestionada_en');
    await expect(db.alertaOperativa.create({ data: datosAlerta({ gestionadaPorId }) })).rejects.toThrow(
      regla,
    );
    await expect(db.alertaOperativa.create({ data: datosAlerta({ gestionadaEn: ahora() }) })).rejects.toThrow(
      regla,
    );
    const alerta = await db.alertaOperativa.create({
      data: datosAlerta({ gestionadaPorId, gestionadaEn: ahora() }),
    });
    await db.despachoNotificacion.create({ data: datosDespacho(alerta.id) });
  });
});
