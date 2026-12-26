import * as alertas from '../../../src/dominios/alertas-gobierno-pmo/enumeraciones';
import { AlertaOperativa } from '../../../src/dominios/alertas-gobierno-pmo/alerta-operativa';
import { DespachoNotificacion } from '../../../src/dominios/alertas-gobierno-pmo/despacho-notificacion';
import { ReporteTrimestral } from '../../../src/dominios/alertas-gobierno-pmo/reporte-trimestral';
import { UsuarioGestion } from '../../../src/dominios/alertas-gobierno-pmo/usuario-gestion';
import { ActividadCodigo } from '../../../src/dominios/ejecucion-tecnica/actividad-codigo';
import { Desarrollador } from '../../../src/dominios/ejecucion-tecnica/desarrollador';
import * as ejecucion from '../../../src/dominios/ejecucion-tecnica/enumeraciones';
import { IncidenteSoporte } from '../../../src/dominios/ejecucion-tecnica/incidente-soporte';
import { ReporteCalidad } from '../../../src/dominios/ejecucion-tecnica/reporte-calidad';
import * as planificacion from '../../../src/dominios/planificacion-poa/enumeraciones';
import { HistoriaSpec } from '../../../src/dominios/planificacion-poa/historia-spec';
import { ModuloFinanciero } from '../../../src/dominios/planificacion-poa/modulo-financiero';
import { ProyectoPOA } from '../../../src/dominios/planificacion-poa/proyecto-poa';
import { TareaIssue } from '../../../src/dominios/planificacion-poa/tarea-issue';
import * as trazabilidad from '../../../src/dominios/trazabilidad-metricas/enumeraciones';
import { ExpedienteTrazabilidad } from '../../../src/dominios/trazabilidad-metricas/expediente-trazabilidad';
import { HitoEtapa } from '../../../src/dominios/trazabilidad-metricas/hito-etapa';
import { IndicadorDesempeno } from '../../../src/dominios/trazabilidad-metricas/indicador-desempeno';
import { RetornoFallo } from '../../../src/dominios/trazabilidad-metricas/retorno-fallo';
import { ErrorOperacionNoImplementada } from '../../../src/utilitarios/validaciones/operacion-no-implementada';

// SC-001: inventario tomado de docs/vista-logica-clases.md §2.3 y §4.
const FECHA = new Date('2026-12-18T00:00:00Z');

const ENUMERACIONES: [string, object, string[]][] = [
  [
    'ModuloCoreFinanciero',
    planificacion.ModuloCoreFinanciero,
    ['FitSwitch', 'SWI', 'CanalesElectronicos', 'Credito', 'Antifraude', 'Nomina'],
  ],
  [
    'EtapaOficial',
    planificacion.EtapaOficial,
    ['1_Analisis', '2_Desarrollo', '3_Certificacion', '4_Despliegue', '5_Estabilizacion'],
  ],
  ['NivelComplejidad', planificacion.NivelComplejidad, ['Baja_2pts', 'Media_5pts', 'Alta_13pts']],
  ['TipoEspecificacion', planificacion.TipoEspecificacion, ['REQ_Requerimiento', 'INI_TI_Iniciativa']],
  [
    'NivelSemaforo',
    ejecucion.NivelSemaforo,
    ['Verde_Disponible', 'Amarillo_CargaOptima', 'Rojo_Sobreasignado'],
  ],
  ['TipoCommit', ejecucion.TipoCommit, ['feat', 'fix', 'test', 'refactor']],
  [
    'EstadoSincronizacion',
    trazabilidad.EstadoSincronizacion,
    [
      'ConsolidadoCompleto',
      'SincronizacionParcialSnapshot',
      'TrabajoSinTrazabilidad',
      'AbortadoPorRiesgoLOPDP',
    ],
  ],
  ['EstadoAlerta', alertas.EstadoAlerta, ['Emitida', 'EnSeguimiento', 'Atendida', 'Suprimida24h']],
  [
    'MotivoAlerta',
    alertas.MotivoAlerta,
    [
      'SobrecargaMayor40h',
      'CertificacionMayor5Dias',
      'RetornoPorFallo',
      'IncidentePrioridad1',
      'CambioPrioridadProyecto',
    ],
  ],
  [
    'CanalNotificacion',
    alertas.CanalNotificacion,
    ['CanalMensajeriaCorporativo', 'ServicioCorreoCorporativo'],
  ],
];

type Caso = {
  clase: string;
  crear: () => object;
  /** Atributos y asociaciones que se entregan al construir. */
  recibidos: Record<string, unknown>;
  /** Constantes del diccionario. */
  constantes?: Record<string, unknown>;
  /** Derivados (`/`): se leen, pero no se reciben. */
  derivados?: string[];
  asociaciones?: string[];
  operaciones: string[];
};

function caso<D extends object>(
  Clase: new (datos: D) => object,
  recibidos: D,
  resto: Omit<Caso, 'clase' | 'crear' | 'recibidos'>,
): Caso {
  return {
    clase: Clase.name,
    crear: () => new Clase(recibidos),
    recibidos: recibidos as Record<string, unknown>,
    ...resto,
  };
}

const CASOS: Caso[] = [
  caso(
    ModuloFinanciero,
    { codigoModulo: 'MOD-FIT', nombreCore: planificacion.ModuloCoreFinanciero.FitSwitch },
    {
      derivados: ['totalTareasActivas', 'tieneCuelloBotella'],
      asociaciones: ['proyectos', 'expedientes'],
      operaciones: ['consolidarPorModulo', 'evaluarCuelloBotellaEmbudo'],
    },
  ),
  caso(
    ProyectoPOA,
    { codigoPOA: 'POA-01', nombreProyecto: 'Proyecto ficticio', prioridadEstrategica: 1 },
    {
      derivados: ['avancePlanificadoVsReal'],
      asociaciones: ['historias'],
      operaciones: ['calcularDesviacionAvance', 'registrarCambioPrioridad'],
    },
  ),
  caso(
    HistoriaSpec,
    {
      codigoSpec: 'REQ-001',
      tipoRequerimiento: planificacion.TipoEspecificacion.REQ_Requerimiento,
      horasEstimadasBase: 16,
      fechaCompromiso: FECHA,
    },
    {
      derivados: ['porcentajeCumplimiento'],
      asociaciones: ['tareas'],
      operaciones: ['desglosarTareasPlanificadas', 'calcularAvancePonderado'],
    },
  ),
  caso(
    TareaIssue,
    {
      codigoIssue: '#101',
      complejidad: planificacion.NivelComplejidad.Media_5pts,
      etapaActual: planificacion.EtapaOficial['2_Desarrollo'],
      porcentajeReportado: 40,
      // D-09: línea base y asunto.
      asunto: 'Trabajo ficticio',
      horasEstimadas: 12,
      fechaInicio: FECHA,
      fechaFin: FECHA,
      predecesoras: ['#100'],
    },
    {
      derivados: ['avanceRealVerificado'],
      asociaciones: ['evidencias', 'incidentes'],
      operaciones: ['validarRespaldoEnCodigo', 'cambiarEtapaOficial', 'enlazarIncidenteGLPI'],
    },
  ),
  caso(
    Desarrollador,
    { codigoDesarrollador: 'DEV-01', nombreCompleto: 'Persona Ficticia' },
    {
      constantes: { capacidadBaseSemanal: 40 },
      derivados: ['horasEfectivasSemana', 'semaforo'],
      asociaciones: ['tareasAsignadas', 'actividadesComoAutor', 'actividadesComoRevisor', 'incidentes'],
      operaciones: ['calcularCargaLaboral40h', 'determinarSemaforoCapacidad', 'auditarDivergenciaAutoria'],
    },
  ),
  caso(
    ActividadCodigo,
    {
      ramaActiva: 'feature/101-ficticia',
      codigoMergeRequest: '!12',
      tipoCommit: ejecucion.TipoCommit.feat,
      mrAprobado: true,
      pipelineCICDExitoso: false,
      // D-09.
      repositorio: 'core/ficticio',
      revisionPendiente: true,
    },
    {
      asociaciones: ['tarea', 'reportesCalidad'],
      operaciones: [
        'verificarCommitsTipados25PorCiento',
        'validarCierreCienPorCiento',
        'clasificarCodigoSinTrazabilidad',
      ],
    },
  ),
  caso(
    IncidenteSoporte,
    { codigoGLPI: 'GLPI #104', esCriticoCoreFinanciero: true, asunto: 'Falla ficticia' },
    {
      derivados: ['horasCargaEstandar', 'puntosFibonacci', 'tieneTareaEspejoRedmine'],
      asociaciones: ['tarea'],
      operaciones: [
        'normalizarReferenciaGLPI',
        'asignarEsfuerzoAutomatico',
        'clasificarSoporteSinTrazabilidad',
      ],
    },
  ),
  caso(
    ReporteCalidad,
    {
      codigoAnalisis: 'AN-1',
      bugsCriticosAbiertos: 0,
      vulnerabilidadesAbiertas: 1,
      fechaInspeccion: FECHA,
    },
    {
      derivados: ['puntosPenalizacion'],
      operaciones: ['calcularPenalizacionCalidad', 'verificarCompuertaCalidad'],
    },
  ),
  caso(
    ExpedienteTrazabilidad,
    {
      codigoExpediente: 'EXP-1',
      llaveNaturalCompuesta: 'tarea:#101',
      estadoSincronizacion: trazabilidad.EstadoSincronizacion.ConsolidadoCompleto,
      anonimizadoLOPDP: true,
      modulo: new ModuloFinanciero({
        codigoModulo: 'MOD-SWI',
        nombreCore: planificacion.ModuloCoreFinanciero.SWI,
      }),
    },
    {
      derivados: ['tieneBrechaEvidencia'],
      asociaciones: ['tarea', 'actividades', 'incidentes', 'hitos', 'indicadores'],
      operaciones: ['unificarHistorial4Niveles', 'verificarCompuertaLOPDP', 'reconstruirCausaRaiz'],
    },
  ),
  caso(
    HitoEtapa,
    {
      etapaOficial: planificacion.EtapaOficial['3_Certificacion'],
      fechaHoraIngreso: FECHA,
      fechaHoraSalida: FECHA,
    },
    {
      derivados: ['diasHabilesPermanencia', 'esCuelloDeBotella'],
      asociaciones: ['retornos'],
      operaciones: ['calcularDiasHabiles', 'detectarAtrasoCertificacion'],
    },
  ),
  caso(
    RetornoFallo,
    {
      codigoRetorno: 'RET-1',
      etapaOrigenRechazo: planificacion.EtapaOficial['3_Certificacion'],
      motivoRechazo: 'Prueba ficticia fallida',
      fechaHoraRetorno: FECHA,
    },
    {
      constantes: { penalizacionCalidad: -10 },
      operaciones: ['registrarRetornoADesarrollo', 'aplicarDescuentoDiezPuntos'],
    },
  ),
  caso(
    IndicadorDesempeno,
    { codigoIndicador: 'IND-1', huellaInmutable12Meses: 'huella-ficticia' },
    {
      constantes: { pesoAvanceReal: 70, pesoCalidadTecnica: 30 },
      derivados: ['puntajeEficiencia'],
      asociaciones: ['retornos', 'reportesCalidad'],
      operaciones: ['calcularEficiencia7030', 'sellarRastroInmutable'],
    },
  ),
  caso(
    AlertaOperativa,
    {
      codigoAlerta: 'AL-1',
      motivo: alertas.MotivoAlerta.RetornoPorFallo,
      mensajeEjecutivoClaro: 'Mensaje ficticio',
      estado: alertas.EstadoAlerta.Emitida,
    },
    {
      derivados: ['suprimidaAntiSpam24h'],
      asociaciones: ['hito', 'desarrollador', 'gestionadaPor', 'despachos'],
      operaciones: ['evaluarUmbralEn200ms', 'verificarSupresion24Horas', 'marcarEstadoGestion'],
    },
  ),
  caso(
    DespachoNotificacion,
    {
      codigoDespacho: 'DES-1',
      canal: alertas.CanalNotificacion.CanalMensajeriaCorporativo,
      destinatarioInstitucional: 'jefatura-ficticia',
      resultadoEntrega: 'Enviada',
    },
    {
      constantes: { cifradoTLSMinimo12: true },
      operaciones: ['despacharCanalMensajeria', 'escalarACorreoPorFallo', 'registrarBitacora100PorCiento'],
    },
  ),
  caso(
    UsuarioGestion,
    { usuarioInstitucional: 'pmo-ficticio', rolAutorizado: 'PMO', filtrosCombinadosActivos: '' },
    {
      constantes: { vistaUnicaSoloLectura: true, cierreSesionMenos200ms: true },
      asociaciones: ['expedientes', 'alertas', 'reportes'],
      operaciones: ['autenticarSesionTLS13', 'consultarYFiltrarTablero', 'gestionarAlertaOperativa'],
    },
  ),
  caso(
    ReporteTrimestral,
    {
      codigoInforme: 'REP-1',
      periodoTrimestre: '2026-T4',
      totalProyectosPOA_REQ_INITI: 6,
      totalIncidentesGLPI: 2,
    },
    {
      derivados: ['certificacionesATiempoVsAtrasadas'],
      asociaciones: ['indicadores'],
      operaciones: ['consolidarMetricasTrimestre', 'exportarInformeEjecutivo'],
    },
  ),
];

/** Nombres declarados en la clase, separados en lecturas (getters) y métodos. */
function miembros(objeto: object) {
  const prototipo = Object.getPrototypeOf(objeto) as object;
  const propiedades = Object.entries(Object.getOwnPropertyDescriptors(prototipo)).filter(
    ([nombre]) => nombre !== 'constructor',
  );
  return {
    lecturas: propiedades.filter(([, p]) => p.get).map(([nombre]) => nombre),
    soloLectura: propiedades.every(([, p]) => !p.set),
    metodos: propiedades.filter(([, p]) => typeof p.value === 'function').map(([nombre]) => nombre),
  };
}

describe('inventario del dominio (SC-001)', () => {
  it.each(ENUMERACIONES)('la enumeración %s tiene sus valores exactos', (_nombre, enumeracion, valores) => {
    expect(Object.values(enumeracion)).toEqual(valores);
    expect(Object.keys(enumeracion)).toEqual(valores);
  });

  it('declara 10 enumeraciones, 16 clases y 40 operaciones', () => {
    expect(ENUMERACIONES).toHaveLength(10);
    expect(new Set(CASOS.map((c) => c.clase)).size).toBe(16);
    expect(CASOS.flatMap((c) => c.operaciones)).toHaveLength(40);
  });

  it('lo que el origen no trae queda ausente, sin valores de relleno (D-09)', () => {
    const historia = new HistoriaSpec({
      codigoSpec: 'REQ-002',
      tipoRequerimiento: planificacion.TipoEspecificacion.REQ_Requerimiento,
    });
    const tarea = new TareaIssue({
      codigoIssue: '#102',
      etapaActual: planificacion.EtapaOficial['1_Analisis'],
      porcentajeReportado: 0,
    });
    expect([historia.horasEstimadasBase, historia.fechaCompromiso]).toEqual([undefined, undefined]);
    expect([tarea.complejidad, tarea.horasEstimadas, tarea.fechaInicio, tarea.fechaFin]).toEqual(
      Array(4).fill(undefined),
    );
    expect(tarea.predecesoras).toEqual([]);
  });

  describe.each(CASOS.map((c) => [c.clase, c] as const))('%s', (clase, datos) => {
    const { recibidos, constantes = {}, derivados = [], asociaciones = [], operaciones } = datos;
    const lecturasEsperadas = [
      ...new Set([...Object.keys(recibidos), ...Object.keys(constantes), ...derivados, ...asociaciones]),
    ];

    it('expone exactamente sus atributos y asociaciones, sin escritura', () => {
      const { lecturas, soloLectura } = miembros(datos.crear());
      expect(lecturas.sort()).toEqual(lecturasEsperadas.sort());
      expect(soloLectura).toBe(true);
    });

    it('lee lo recibido y las constantes, y no inventa los derivados', () => {
      const objeto = datos.crear() as Record<string, unknown>;
      for (const [nombre, valor] of Object.entries({ ...recibidos, ...constantes })) {
        expect(objeto[nombre]).toEqual(valor);
      }
      for (const nombre of derivados) expect(objeto[nombre]).toBeUndefined();
    });

    it('no tiene más métodos que sus operaciones', () => {
      expect(miembros(datos.crear()).metodos.sort()).toEqual([...operaciones].sort());
    });

    it.each(operaciones)('%s() falla explícitamente', async (operacion) => {
      const objeto = datos.crear() as Record<string, (...args: unknown[]) => unknown>;
      // Las operaciones con «Promise» rechazan en lugar de lanzar: «await» cubre ambos casos.
      const error = await (async () => objeto[operacion](1))().then(
        () => undefined,
        (motivo: unknown) => motivo,
      );
      expect(error).toBeInstanceOf(ErrorOperacionNoImplementada);
      expect(error).toMatchObject({ clase, operacion });
    });
  });
});
