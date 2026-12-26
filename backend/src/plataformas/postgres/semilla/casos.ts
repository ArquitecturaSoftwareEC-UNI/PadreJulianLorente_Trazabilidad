// Datos de la semilla (FR-015 y FR-016). Todo es ficticio. Las relaciones van por código de negocio.

/** Viernes al que se refieren las permanencias y la semana de carga. */
export const FECHA_REFERENCIA = '2026-12-18';

const fecha = (dia: string, hora = '09:00') => new Date(`${dia}T${hora}:00-05:00`);
/** «12-07» → 7 de diciembre de 2026. */
const en = (mesDia: string) => fecha(`2026-${mesDia}`);

const MODULOS = [
  ['MOD-FIT', 'FitSwitch', 'FitSwitch'],
  ['MOD-SWI', 'SWI', 'SWI'],
  ['MOD-CAN', 'CanalesElectronicos', 'Canales Electrónicos'],
  ['MOD-CRE', 'Credito', 'Crédito'],
  ['MOD-ANT', 'Antifraude', 'Antifraude'],
  ['MOD-NOM', 'Nomina', 'Nómina'],
] as const;

type Etapa = '1_Analisis' | '2_Desarrollo' | '3_Certificacion' | '4_Despliegue' | '5_Estabilizacion';
type Complejidad = 'Baja_2pts' | 'Media_5pts' | 'Alta_13pts';

export interface Datos {
  modulos: { codigoModulo: string; nombreCore: string }[];
  usuarios: { usuarioInstitucional: string; rolAutorizado: string }[];
  desarrolladores: {
    codigoDesarrollador: string;
    nombreCompleto: string;
    horasEfectivasSemana: number | null;
    semaforo: string | null;
  }[];
  proyectos: {
    codigoPoa: string;
    codigoModulo: string;
    nombreProyecto: string;
    prioridadEstrategica: number;
    enlaceOrigen?: string;
  }[];
  historias: {
    codigoSpec: string;
    codigoPoa: string;
    tipoRequerimiento: string;
    horasEstimadasBase: number | null;
    fechaCompromiso: Date | null;
    enlaceOrigen?: string;
  }[];
  tareas: {
    codigoIssue: string;
    codigoSpec: string;
    codigoDesarrollador: string;
    complejidad: Complejidad | null;
    etapaActual: Etapa;
    porcentajeReportado: number;
    avanceRealVerificado: number | null;
    asunto?: string;
    horasEstimadas?: number | null;
    fechaInicio?: Date;
    predecesoras?: string[];
    enlaceOrigen?: string;
  }[];
  expedientes: {
    llaveNaturalCompuesta: string;
    codigoExpediente: string;
    codigoModulo: string;
    codigoIssue: string | null;
    estadoSincronizacion: string;
    tieneBrechaEvidencia: boolean;
  }[];
  actividades: {
    hashCommit: string;
    codigoIssue: string | null;
    codigoExpediente: string | null;
    ramaActiva: string;
    codigoMergeRequest: string | null;
    tipoCommit: string;
    mrAprobado: boolean;
    pipelineCicdExitoso: boolean;
    repositorio: string;
    revisionPendiente: boolean;
    enlaceOrigen: string;
  }[];
  participantes: { hashCommit: string; codigoDesarrollador: string; rol: 'autor' | 'revisor' }[];
  incidentes: {
    codigoGlpi: string;
    codigoExpediente: string;
    codigoDesarrollador: string;
    esCriticoCoreFinanciero: boolean;
    horasEstimadasManual: number | null;
    asunto: string;
    enlaceOrigen: string;
  }[];
  reportesCalidad: {
    codigoAnalisis: string;
    hashCommit: string;
    bugsCriticosAbiertos: number;
    vulnerabilidadesAbiertas: number;
    fechaInspeccion: Date;
    enlaceOrigen: string;
  }[];
  /** Como máximo una visita a cada etapa por fecha de ingreso; sin salida es la etapa actual. */
  hitos: {
    codigoExpediente: string;
    etapaOficial: Etapa;
    fechaHoraIngreso: Date;
    fechaHoraSalida: Date | null;
    diasHabilesPermanencia: number;
  }[];
  retornos: {
    codigoRetorno: string;
    codigoExpediente: string;
    fechaHoraIngresoHito: Date;
    etapaOrigenRechazo: Etapa;
    motivoRechazo: string;
    fechaHoraRetorno: Date;
    penalizacionCalidad: number;
  }[];
  indicadores: {
    codigoIndicador: string;
    codigoExpediente: string;
    pesoAvanceReal: number;
    pesoCalidadTecnica: number;
    puntajeEficiencia: number;
    huellaInmutable: string;
    versionFormula: string;
    entradas: Record<string, number>;
    codigosRetorno: string[];
    codigosAnalisis: string[];
  }[];
  alertas: {
    codigoAlerta: string;
    hito: { codigoExpediente: string; etapaOficial: Etapa; fechaHoraIngreso: Date } | null;
    codigoDesarrollador: string;
    gestionadaPor: string | null;
    gestionadaEn: Date | null;
    motivo: string;
    mensajeEjecutivoClaro: string;
    estado: string;
    emitidaEn: Date;
    claveAntispam: string;
    criticidad: 'Critica' | 'Alta' | 'Media';
    codigoModulo: string | null;
  }[];
  despachos: {
    codigoDespacho: string;
    codigoAlerta: string;
    canal: string;
    destinatarioInstitucional: string;
    resultadoEntrega: string;
    registradoEn: Date;
  }[];
  sincronizaciones: {
    fuente: string;
    ultimaConsolidacion: Date;
    ultimoIntento: Date;
    resultadoUltimoIntento: string;
    usaRespaldo: boolean;
  }[];
}

const vacios = (): Datos => ({
  modulos: MODULOS.map(([codigoModulo, nombreCore]) => ({ codigoModulo, nombreCore })),
  usuarios: [],
  desarrolladores: [],
  proyectos: [],
  historias: [],
  tareas: [],
  expedientes: [],
  actividades: [],
  participantes: [],
  incidentes: [],
  reportesCalidad: [],
  hitos: [],
  retornos: [],
  indicadores: [],
  alertas: [],
  despachos: [],
  sincronizaciones: [],
});

const persona = (
  codigoDesarrollador: string,
  nombre: string,
  horas: number | null = null,
  semaforo: string | null = null,
) => ({
  codigoDesarrollador,
  nombreCompleto: `Persona Ficticia ${nombre}`,
  horasEfectivasSemana: horas,
  semaforo,
});

// Una historia por proyecto: épica POA/PETI, especificación REQ o INI.TI, módulo y repositorio.
const HISTORIAS = [
  ['REQ-101', 'POA-2026-01', 'MOD-SWI', 'Interoperabilidad de pagos', 'core/swi'],
  ['REQ-102', 'POA-2026-02', 'MOD-CRE', 'Originación de crédito en línea', 'core/credito'],
  ['INI.TI-201', 'PETI-2026-03', 'MOD-CAN', 'Renovación de la banca móvil', 'canales/movil'],
  ['REQ-103', 'POA-2026-04', 'MOD-ANT', 'Reglas de detección de fraude', 'core/antifraude'],
  ['REQ-104', 'POA-2026-05', 'MOD-NOM', 'Acreditación de nómina', 'core/nomina'],
  ['INI.TI-202', 'PETI-2026-06', 'MOD-FIT', 'Actualización del conmutador', 'core/fitswitch'],
] as const;
/** La historia que el origen entrega sin horas ni fecha compromiso. */
const SIN_LINEA_BASE = 'INI.TI-202';

/** Tarea, especificación, asignado, complejidad, % reportado, % verificado y sus visitas a etapas. */
type FilaTarea = [string, string, string, Complejidad | null, number, number | null, Visita[]];
type Visita = [etapa: Etapa, ingreso: string, salida: string | null, dias: number];
const TAREAS: FilaTarea[] = [
  // Sin complejidad.
  ['#101', 'REQ-101', 'DEV-05', null, 10, null, [['1_Analisis', '12-16', null, 2]]],
  // 25 % sin evidencia: aún no la exige.
  [
    '#102',
    'REQ-101',
    'DEV-05',
    'Media_5pts',
    25,
    25,
    [
      ['1_Analisis', '12-07', '12-09', 2],
      ['2_Desarrollo', '12-09', null, 7],
    ],
  ],
  // 26 % sin evidencia: brecha.
  ['#103', 'REQ-102', 'DEV-06', 'Alta_13pts', 26, 0, [['2_Desarrollo', '12-10', null, 6]]],
  // 100 % sin fusión aprobada: brecha.
  ['#104', 'INI.TI-201', 'DEV-05', 'Media_5pts', 100, 75, [['2_Desarrollo', '12-08', null, 8]]],
  [
    '#105',
    'REQ-103',
    'DEV-06',
    'Media_5pts',
    80,
    80,
    [
      ['2_Desarrollo', '12-01', '12-11', 8],
      ['3_Certificacion', '12-11', null, 5],
    ],
  ],
  [
    '#106',
    'REQ-103',
    'DEV-06',
    'Alta_13pts',
    90,
    90,
    [
      ['2_Desarrollo', '12-01', '12-10', 7],
      ['3_Certificacion', '12-10', null, 6],
    ],
  ],
  // Caso de control D-01: avance completo, un retorno desde Certificación y sin hallazgos.
  [
    '#107',
    'REQ-104',
    'DEV-05',
    'Baja_2pts',
    100,
    100,
    [
      ['1_Analisis', '11-16', '11-18', 2],
      ['2_Desarrollo', '11-18', '11-27', 7],
      ['3_Certificacion', '11-27', '12-02', 3],
      ['2_Desarrollo', '12-02', '12-09', 5],
      ['3_Certificacion', '12-09', '12-15', 4],
      ['4_Despliegue', '12-15', null, 3],
    ],
  ],
  // Autor de los commits distinto del asignado.
  [
    '#108',
    'INI.TI-202',
    'DEV-05',
    'Media_5pts',
    100,
    100,
    [
      ['4_Despliegue', '12-09', '12-11', 2],
      ['5_Estabilizacion', '12-11', null, 5],
    ],
  ],
  ['#109', 'INI.TI-202', 'DEV-06', 'Media_5pts', 50, 50, [['2_Desarrollo', '12-14', null, 4]]],
  // Trabajo en curso de las personas con las cargas límite.
  ['#110', 'REQ-101', 'DEV-01', 'Media_5pts', 20, 20, [['2_Desarrollo', '12-14', null, 4]]],
  ['#111', 'REQ-102', 'DEV-02', 'Media_5pts', 20, 20, [['2_Desarrollo', '12-14', null, 4]]],
  ['#112', 'INI.TI-201', 'DEV-03', 'Media_5pts', 20, 20, [['2_Desarrollo', '12-14', null, 4]]],
  ['#113', 'REQ-104', 'DEV-04', 'Media_5pts', 20, 20, [['2_Desarrollo', '12-14', null, 4]]],
];

/** Asunto, horas estimadas (la de #103 no viene del origen) y predecesoras. */
const DETALLE: Record<string, [asunto: string, horas: number | null, predecesoras?: string[]]> = {
  '#101': ['Catálogo de instituciones', 8],
  '#102': ['Conciliación de transferencias', 16],
  '#103': ['Simulador de cuotas', null],
  '#104': ['Inicio de sesión de la banca móvil', 24],
  '#105': ['Reglas por monto inusual', 20],
  '#106': ['Bloqueo preventivo de tarjetas', 32, ['#105']],
  '#107': ['Archivo de acreditación', 12],
  '#108': ['Nueva versión del conmutador', 16],
  '#109': ['Monitoreo del conmutador', 10],
  '#110': ['Validación de mensajes de pago', 9],
  '#111': ['Consulta de cupo de crédito', 16],
  '#112': ['Notificaciones de la banca móvil', 24],
  '#113': ['Comprobantes de acreditación', 24],
};
const CON_BRECHA = ['#103', '#104'];
const PARCIAL = '#102';

/** Commit, tarea, autor, revisor (QA cruzado) y estado de su solicitud de fusión. */
type Fusion = 'abierta' | 'fusionada' | 'cerrada';
const COMMITS: [string, string, string, string | null, Fusion][] = [
  // Cerrada sin aprobar: ya no pesa en la carga de quien la revisó.
  ['c0de104', '#104', 'DEV-05', 'DEV-03', 'cerrada'],
  ['c0de105', '#105', 'DEV-06', 'DEV-01', 'abierta'],
  ['c0de106', '#106', 'DEV-06', 'DEV-02', 'abierta'],
  ['c0de107', '#107', 'DEV-05', 'DEV-06', 'fusionada'],
  ['c0de108', '#108', 'DEV-06', null, 'fusionada'],
  ['c0de109', '#109', 'DEV-06', 'DEV-04', 'abierta'],
];

/**
 * Ticket sin tarea, asunto, responsable, crítico y horas estimadas a mano. Sin estimación valen 8 h (crítico) o 4 h.
 * Con la tarea en curso de cada persona y su revisión pendiente (2 h) suman sus 29, 30, 40 y 41 horas.
 */
const INCIDENTES: [string, string, string, string, boolean, number | null][] = [
  ['9101', 'MOD-SWI', 'Caída del servicio de pagos', 'DEV-01', true, null],
  ['9102', 'MOD-CAN', 'La banca móvil no muestra saldos', 'DEV-01', false, null],
  ['9103', 'MOD-FIT', 'Lentitud del conmutador', 'DEV-01', false, 6],
  ['9104', 'MOD-CAN', 'Error al descargar comprobantes', 'DEV-02', false, null],
  ['9105', 'MOD-SWI', 'Transferencias duplicadas', 'DEV-02', false, 8],
  ['9106', 'MOD-CRE', 'No se desembolsan créditos', 'DEV-03', true, null],
  ['9107', 'MOD-CRE', 'Tabla de amortización incorrecta', 'DEV-03', false, 8],
  ['9108', 'MOD-FIT', 'Rechazo de tarjetas', 'DEV-04', true, null],
  ['9109', 'MOD-SWI', 'Reporte de cierre incompleto', 'DEV-04', false, 7],
];

const RAMA_SUELTA = 'hotfix/conciliacion-ficticia';
const REPOSITORIO_SUELTO = 'canales/movil';
const enlaceCommit = (repositorio: string, hash: string) =>
  `https://gitlab.example/${repositorio}/-/commit/${hash}`;

/** Los casos límite de FR-015. */
export function casos(): Datos {
  const datos = vacios();
  datos.usuarios = [
    { usuarioInstitucional: 'jefatura.ficticia', rolAutorizado: 'Jefe de Desarrollo' },
    { usuarioInstitucional: 'pmo.ficticia', rolAutorizado: 'PMO' },
  ];
  datos.desarrolladores = [
    persona('DEV-01', 'Uno', 29, 'Verde_Disponible'),
    persona('DEV-02', 'Dos', 30, 'Amarillo_CargaOptima'),
    persona('DEV-03', 'Tres', 40, 'Amarillo_CargaOptima'),
    persona('DEV-04', 'Cuatro', 41, 'Rojo_Sobreasignado'),
    persona('DEV-05', 'Cinco'),
    persona('DEV-06', 'Seis'),
  ];
  HISTORIAS.forEach(([codigoSpec, codigoPoa, codigoModulo, nombreProyecto], i) => {
    datos.proyectos.push({
      codigoPoa,
      codigoModulo,
      nombreProyecto,
      prioridadEstrategica: i + 1,
      enlaceOrigen: `https://redmine.example/projects/${codigoPoa.toLowerCase()}`,
    });
    const sinLineaBase = codigoSpec === SIN_LINEA_BASE;
    datos.historias.push({
      codigoSpec,
      codigoPoa,
      tipoRequerimiento: codigoSpec.startsWith('REQ') ? 'REQ_Requerimiento' : 'INI_TI_Iniciativa',
      horasEstimadasBase: sinLineaBase ? null : 80,
      fechaCompromiso: sinLineaBase ? null : en('12-31'),
      enlaceOrigen: `https://redmine.example/versions/${codigoSpec}`,
    });
  });
  const historiaDe = (spec: string) => HISTORIAS.find(([codigo]) => codigo === spec)!;
  const moduloDe = (spec: string) => historiaDe(spec)[2];
  const repositorioDe = (codigoIssue: string) =>
    historiaDe(TAREAS.find(([codigo]) => codigo === codigoIssue)![1])[4];

  for (const [codigoIssue, codigoSpec, dev, complejidad, reportado, verificado, visitas] of TAREAS) {
    const codigoExpediente = `EXP-${codigoIssue.slice(1)}`;
    datos.tareas.push({
      codigoIssue,
      codigoSpec,
      codigoDesarrollador: dev,
      complejidad,
      etapaActual: visitas[visitas.length - 1][0],
      porcentajeReportado: reportado,
      avanceRealVerificado: verificado,
      asunto: DETALLE[codigoIssue][0],
      horasEstimadas: DETALLE[codigoIssue][1],
      fechaInicio: en(visitas[0][1]),
      predecesoras: DETALLE[codigoIssue][2] ?? [],
      enlaceOrigen: `https://redmine.example/issues/${codigoIssue.slice(1)}`,
    });
    datos.expedientes.push({
      llaveNaturalCompuesta: `tarea:${codigoIssue}`,
      codigoExpediente,
      codigoModulo: moduloDe(codigoSpec),
      codigoIssue,
      estadoSincronizacion: codigoIssue === PARCIAL ? 'SincronizacionParcialSnapshot' : 'ConsolidadoCompleto',
      tieneBrechaEvidencia: CON_BRECHA.includes(codigoIssue),
    });
    for (const [etapaOficial, ingreso, salida, dias] of visitas) {
      datos.hitos.push({
        codigoExpediente,
        etapaOficial,
        fechaHoraIngreso: en(ingreso),
        fechaHoraSalida: salida ? en(salida) : null,
        diasHabilesPermanencia: dias,
      });
    }
  }

  for (const [hashCommit, codigoIssue, autor, revisor, fusion] of COMMITS) {
    const aprobado = fusion === 'fusionada';
    const repositorio = repositorioDe(codigoIssue);
    datos.actividades.push({
      hashCommit,
      codigoIssue,
      codigoExpediente: null,
      ramaActiva: `feature/${codigoIssue.slice(1)}`,
      codigoMergeRequest: `MR-${codigoIssue.slice(1)}`,
      tipoCommit: 'feat',
      mrAprobado: aprobado,
      pipelineCicdExitoso: aprobado,
      repositorio,
      revisionPendiente: fusion === 'abierta',
      enlaceOrigen: enlaceCommit(repositorio, hashCommit),
    });
    datos.participantes.push({ hashCommit, codigoDesarrollador: autor, rol: 'autor' });
    if (revisor) datos.participantes.push({ hashCommit, codigoDesarrollador: revisor, rol: 'revisor' });
  }

  // Trabajo en código sin tarea (RF-021).
  const sinTarea = (llave: string, codigoExpediente: string, codigoModulo: string) =>
    datos.expedientes.push({
      llaveNaturalCompuesta: llave,
      codigoExpediente,
      codigoModulo,
      codigoIssue: null,
      estadoSincronizacion: 'TrabajoSinTrazabilidad',
      tieneBrechaEvidencia: false,
    });
  sinTarea(`rama:${RAMA_SUELTA}`, 'EXP-RAMA-1', 'MOD-CAN');
  datos.actividades.push({
    hashCommit: 'c0de201',
    codigoIssue: null,
    codigoExpediente: 'EXP-RAMA-1',
    ramaActiva: RAMA_SUELTA,
    codigoMergeRequest: null,
    tipoCommit: 'fix',
    mrAprobado: false,
    pipelineCicdExitoso: false,
    repositorio: REPOSITORIO_SUELTO,
    revisionPendiente: false,
    enlaceOrigen: enlaceCommit(REPOSITORIO_SUELTO, 'c0de201'),
  });
  datos.participantes.push({ hashCommit: 'c0de201', codigoDesarrollador: 'DEV-06', rol: 'autor' });

  // Soporte sin tarea (RF-022).
  for (const [codigoGlpi, codigoModulo, asunto, dev, critico, horas] of INCIDENTES) {
    const codigoExpediente = `EXP-GLPI-${codigoGlpi}`;
    sinTarea(`glpi:${codigoGlpi}`, codigoExpediente, codigoModulo);
    datos.incidentes.push({
      codigoGlpi,
      codigoExpediente,
      codigoDesarrollador: dev,
      esCriticoCoreFinanciero: critico,
      horasEstimadasManual: horas,
      asunto,
      enlaceOrigen: `https://glpi.example/front/ticket.form.php?id=${codigoGlpi}`,
    });
  }

  datos.reportesCalidad = [
    {
      codigoAnalisis: 'AN-105',
      hashCommit: 'c0de105',
      bugsCriticosAbiertos: 1,
      vulnerabilidadesAbiertas: 2,
      fechaInspeccion: en('12-11'),
      enlaceOrigen: 'https://sonarqube.example/dashboard?id=AN-105',
    },
    {
      codigoAnalisis: 'AN-107',
      hashCommit: 'c0de107',
      bugsCriticosAbiertos: 0,
      vulnerabilidadesAbiertas: 0,
      fechaInspeccion: en('12-15'),
      enlaceOrigen: 'https://sonarqube.example/dashboard?id=AN-107',
    },
  ];
  datos.retornos = [
    {
      codigoRetorno: 'RET-107',
      codigoExpediente: 'EXP-107',
      fechaHoraIngresoHito: en('11-27'),
      etapaOrigenRechazo: '3_Certificacion',
      motivoRechazo: 'Falló una prueba de certificación',
      fechaHoraRetorno: fecha('2026-12-02', '08:30'),
      penalizacionCalidad: -10,
    },
  ];
  // Valores escritos, no calculados: la fórmula D-01 vive en un solo lugar (011).
  datos.indicadores = [
    {
      codigoIndicador: 'IND-107',
      codigoExpediente: 'EXP-107',
      pesoAvanceReal: 70,
      pesoCalidadTecnica: 30,
      puntajeEficiencia: 97,
      huellaInmutable: 'semilla-control-d01',
      versionFormula: 'D-01',
      entradas: {
        avanceRealVerificado: 100,
        avancePlanificadoALaFecha: 100,
        retornos: 1,
        bugsCriticos: 0,
        vulnerabilidades: 0,
      },
      codigosRetorno: ['RET-107'],
      codigosAnalisis: ['AN-107'],
    },
  ];

  const certificacion = (codigoExpediente: string, ingreso: string) => ({
    codigoExpediente,
    etapaOficial: '3_Certificacion' as const,
    fechaHoraIngreso: en(ingreso),
  });
  const alerta = (
    codigoAlerta: string,
    estado: string,
    motivo: string,
    mensaje: string,
    extra: Partial<Datos['alertas'][number]> &
      Pick<Datos['alertas'][number], 'codigoDesarrollador' | 'claveAntispam' | 'criticidad'>,
  ) => ({
    codigoAlerta,
    estado,
    motivo,
    mensajeEjecutivoClaro: mensaje,
    hito: null,
    codigoModulo: null,
    gestionadaPor: null,
    gestionadaEn: null,
    emitidaEn: en('12-18'),
    ...extra,
  });
  datos.alertas = [
    alerta(
      'ALT-001',
      'Emitida',
      'SobrecargaMayor40h',
      'Persona Ficticia Cuatro registra 41 horas esta semana y supera las 40 disponibles.',
      { codigoDesarrollador: 'DEV-04', claveAntispam: 'carga:DEV-04', criticidad: 'Alta' },
    ),
    alerta(
      'ALT-002',
      'EnSeguimiento',
      'CertificacionMayor5Dias',
      'Antifraude: un trabajo de Persona Ficticia Seis lleva 6 días hábiles en Certificación.',
      {
        codigoDesarrollador: 'DEV-06',
        claveAntispam: 'certificacion:#106',
        criticidad: 'Critica',
        codigoModulo: 'MOD-ANT',
        hito: certificacion('EXP-106', '12-10'),
        gestionadaPor: 'pmo.ficticia',
        gestionadaEn: fecha('2026-12-18', '10:00'),
      },
    ),
    alerta(
      'ALT-003',
      'Atendida',
      'RetornoPorFallo',
      'Nómina: un trabajo de Persona Ficticia Cinco volvió a Desarrollo porque falló su certificación.',
      {
        codigoDesarrollador: 'DEV-05',
        claveAntispam: 'retorno:#107',
        criticidad: 'Media',
        codigoModulo: 'MOD-NOM',
        hito: certificacion('EXP-107', '11-27'),
        emitidaEn: en('12-02'),
        gestionadaPor: 'jefatura.ficticia',
        gestionadaEn: en('12-03'),
      },
    ),
    alerta(
      'ALT-004',
      'Suprimida24h',
      'CertificacionMayor5Dias',
      'Antifraude: un trabajo de Persona Ficticia Seis sigue en Certificación; ya se avisó hoy.',
      {
        codigoDesarrollador: 'DEV-06',
        claveAntispam: 'certificacion:#106',
        criticidad: 'Critica',
        codigoModulo: 'MOD-ANT',
        hito: certificacion('EXP-106', '12-10'),
        emitidaEn: fecha('2026-12-18', '11:00'),
      },
    ),
  ];
  const despacho = (
    codigoDespacho: string,
    codigoAlerta: string,
    canal: 'CanalMensajeriaCorporativo' | 'ServicioCorreoCorporativo',
    resultadoEntrega = 'Enviada',
  ) => ({
    codigoDespacho,
    codigoAlerta,
    canal,
    resultadoEntrega,
    destinatarioInstitucional:
      canal === 'ServicioCorreoCorporativo' ? 'jefatura.ficticia' : 'canal-desarrollo',
    registradoEn: datos.alertas.find((a) => a.codigoAlerta === codigoAlerta)!.emitidaEn,
  });
  datos.despachos = [
    despacho('DES-001', 'ALT-001', 'CanalMensajeriaCorporativo'),
    despacho('DES-002', 'ALT-002', 'CanalMensajeriaCorporativo'),
    despacho('DES-003', 'ALT-002', 'ServicioCorreoCorporativo'),
    despacho('DES-004', 'ALT-003', 'CanalMensajeriaCorporativo'),
    despacho('DES-005', 'ALT-004', 'CanalMensajeriaCorporativo', 'Suprimida24h'),
  ];

  // La última vez que SonarQube no respondió: sus datos son los del ciclo anterior (RNF-008).
  const ciclo = fecha(FECHA_REFERENCIA, '12:00');
  const anterior = fecha(FECHA_REFERENCIA, '11:55');
  datos.sincronizaciones = ['Redmine', 'GLPI', 'GitLab', 'SonarQube'].map((fuente) => {
    const conRespaldo = fuente === 'SonarQube';
    return {
      fuente,
      ultimaConsolidacion: conRespaldo ? anterior : ciclo,
      ultimoIntento: ciclo,
      resultadoUltimoIntento: conRespaldo ? 'EsperaAgotada' : 'Exito',
      usaRespaldo: conRespaldo,
    };
  });
  return datos;
}

const PERSONAS_VOLUMEN = 25;
const HISTORIAS_VOLUMEN = 60;

/** «cantidad» expedientes con su tarea y su etapa actual, para medir tiempos. Sus personas son aparte. */
export function volumen(cantidad: number): Datos {
  const datos = vacios();
  const dos = (n: number) => String(n).padStart(2, '0');
  for (let i = 0; i < PERSONAS_VOLUMEN; i++) {
    datos.desarrolladores.push(persona(`DEV-VOL-${dos(i)}`, `de volumen ${dos(i)}`));
  }
  MODULOS.forEach(([codigoModulo, , nombre], i) => {
    datos.proyectos.push({
      codigoPoa: `POA-VOL-${i}`,
      codigoModulo,
      nombreProyecto: `Proyecto de volumen de ${nombre}`,
      prioridadEstrategica: 10 + i,
    });
  });
  for (let i = 0; i < HISTORIAS_VOLUMEN; i++) {
    datos.historias.push({
      codigoSpec: `REQ-VOL-${dos(i)}`,
      codigoPoa: `POA-VOL-${i % MODULOS.length}`,
      tipoRequerimiento: 'REQ_Requerimiento',
      horasEstimadasBase: 120,
      fechaCompromiso: en('12-31'),
    });
  }

  const etapas: Etapa[] = [
    '1_Analisis',
    '2_Desarrollo',
    '3_Certificacion',
    '4_Despliegue',
    '5_Estabilizacion',
  ];
  const complejidades: Complejidad[] = ['Baja_2pts', 'Media_5pts', 'Alta_13pts'];
  for (let i = 0; i < cantidad; i++) {
    const numero = `V${String(i).padStart(6, '0')}`;
    const historia = i % HISTORIAS_VOLUMEN;
    const etapa = etapas[i % etapas.length];
    const dia = 1 + (i % 17);
    datos.tareas.push({
      codigoIssue: `#${numero}`,
      codigoSpec: `REQ-VOL-${dos(historia)}`,
      codigoDesarrollador: `DEV-VOL-${dos(i % PERSONAS_VOLUMEN)}`,
      complejidad: complejidades[i % complejidades.length],
      etapaActual: etapa,
      porcentajeReportado: 20,
      avanceRealVerificado: 20,
    });
    datos.expedientes.push({
      llaveNaturalCompuesta: `tarea:#${numero}`,
      codigoExpediente: `EXP-${numero}`,
      codigoModulo: MODULOS[historia % MODULOS.length][0],
      codigoIssue: `#${numero}`,
      estadoSincronizacion: 'ConsolidadoCompleto',
      tieneBrechaEvidencia: false,
    });
    const ingreso = en(`12-${dos(dia)}`);
    datos.hitos.push({
      codigoExpediente: `EXP-${numero}`,
      etapaOficial: etapa,
      fechaHoraIngreso: ingreso,
      fechaHoraSalida: null,
      diasHabilesPermanencia: Math.ceil(((18 - dia) * 5) / 7),
    });
  }
  return datos;
}
