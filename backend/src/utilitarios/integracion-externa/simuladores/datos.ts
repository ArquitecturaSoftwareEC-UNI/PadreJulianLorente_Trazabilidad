// Datos ficticios de las 4 fuentes, con los códigos de la semilla. «t» pasa cada texto libre por el escenario.

export type Adorno = (texto: string) => string;

/** «12-07» → 7 de diciembre de 2026, 09:00 de Ecuador. */
const en = (mesDia: string) => `2026-${mesDia}T09:00:00-05:00`;

const PERSONAS = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis'];

/** Especificación, proyecto, módulo, nombre del proyecto y repositorio. */
const PROYECTOS = [
  ['REQ-101', 'POA-2026-01', 'SWI', 'Interoperabilidad de pagos', 'core/swi'],
  ['REQ-102', 'POA-2026-02', 'Crédito', 'Originación de crédito en línea', 'core/credito'],
  ['INI.TI-201', 'PETI-2026-03', 'Canales Electrónicos', 'Renovación de la banca móvil', 'canales/movil'],
  ['REQ-103', 'POA-2026-04', 'Antifraude', 'Reglas de detección de fraude', 'core/antifraude'],
  ['REQ-104', 'POA-2026-05', 'Nómina', 'Acreditación de nómina', 'core/nomina'],
  ['INI.TI-202', 'PETI-2026-06', 'FitSwitch', 'Actualización del conmutador', 'core/fitswitch'],
] as const;

type Visita = [estado: string, desde: string];

interface Tarea {
  id: number;
  spec: string;
  dev: string;
  asunto: string;
  nivel?: 1 | 2 | 3;
  reportado: number;
  horas?: number;
  visitas: Visita[];
  predecesoras?: string[];
  glpi?: string;
}

const TAREAS: Tarea[] = [
  // Sin complejidad.
  {
    id: 101,
    spec: 'REQ-101',
    dev: 'DEV-05',
    asunto: 'Catálogo de instituciones',
    reportado: 10,
    horas: 8,
    visitas: [['Análisis', '12-16']],
  },
  {
    id: 102,
    spec: 'REQ-101',
    dev: 'DEV-05',
    asunto: 'Conciliación de transferencias',
    nivel: 2,
    reportado: 25,
    horas: 16,
    visitas: [
      ['Análisis', '12-07'],
      ['En curso', '12-09'],
    ],
  },
  // Sin estimación de horas.
  {
    id: 103,
    spec: 'REQ-102',
    dev: 'DEV-06',
    asunto: 'Simulador de cuotas',
    nivel: 3,
    reportado: 26,
    visitas: [['En curso', '12-10']],
  },
  // Referencia al ticket mal escrita (RF-013).
  {
    id: 104,
    spec: 'INI.TI-201',
    dev: 'DEV-05',
    asunto: 'Inicio de sesión de la banca móvil',
    nivel: 2,
    reportado: 100,
    horas: 24,
    visitas: [['En curso', '12-08']],
    glpi: 'GPLI #9102',
  },
  {
    id: 105,
    spec: 'REQ-103',
    dev: 'DEV-06',
    asunto: 'Reglas por monto inusual',
    nivel: 2,
    reportado: 80,
    horas: 20,
    visitas: [
      ['En curso', '12-01'],
      ['Certificación', '12-11'],
    ],
  },
  {
    id: 106,
    spec: 'REQ-103',
    dev: 'DEV-06',
    asunto: 'Bloqueo preventivo de tarjetas',
    nivel: 3,
    reportado: 90,
    horas: 32,
    visitas: [
      ['En curso', '12-01'],
      ['Certificación', '12-10'],
    ],
    predecesoras: ['#105'],
  },
  // Un retorno desde Certificación.
  {
    id: 107,
    spec: 'REQ-104',
    dev: 'DEV-05',
    asunto: 'Archivo de acreditación',
    nivel: 1,
    reportado: 100,
    horas: 12,
    visitas: [
      ['Análisis', '11-16'],
      ['En curso', '11-18'],
      ['Certificación', '11-27'],
      ['En curso', '12-02'],
      ['Certificación', '12-09'],
      ['Despliegue', '12-15'],
    ],
  },
  {
    id: 108,
    spec: 'INI.TI-202',
    dev: 'DEV-05',
    asunto: 'Nueva versión del conmutador',
    nivel: 2,
    reportado: 100,
    horas: 16,
    visitas: [
      ['Despliegue', '12-09'],
      ['Estabilización', '12-11'],
    ],
    glpi: 'GLPI #9108',
  },
  {
    id: 109,
    spec: 'INI.TI-202',
    dev: 'DEV-06',
    asunto: 'Monitoreo del conmutador',
    nivel: 2,
    reportado: 50,
    horas: 10,
    visitas: [['En curso', '12-14']],
  },
  // Trabajo en curso de quienes solo tenían soporte y revisiones.
  {
    id: 110,
    spec: 'REQ-101',
    dev: 'DEV-01',
    asunto: 'Validación de mensajes de pago',
    nivel: 2,
    reportado: 20,
    horas: 9,
    visitas: [['En curso', '12-14']],
  },
  {
    id: 111,
    spec: 'REQ-102',
    dev: 'DEV-02',
    asunto: 'Consulta de cupo de crédito',
    nivel: 2,
    reportado: 20,
    horas: 16,
    visitas: [['En curso', '12-14']],
  },
  {
    id: 112,
    spec: 'INI.TI-201',
    dev: 'DEV-03',
    asunto: 'Notificaciones de la banca móvil',
    nivel: 2,
    reportado: 20,
    horas: 24,
    visitas: [['En curso', '12-14']],
  },
  {
    id: 113,
    spec: 'REQ-104',
    dev: 'DEV-04',
    asunto: 'Comprobantes de acreditación',
    nivel: 2,
    reportado: 20,
    horas: 24,
    visitas: [['En curso', '12-14']],
  },
];

const especificacion = (spec: string) => PROYECTOS.find(([codigo]) => codigo === spec)!;
const tareaDe = (id: number) => TAREAS.find((tarea) => tarea.id === id)!;
const repositorioDe = (id: number) => especificacion(tareaDe(id).spec)[4];

function cambios(visitas: Visita[], t: Adorno) {
  return visitas.slice(1).map(([a, desde], i) => {
    const de = visitas[i][0];
    const retorno = de === 'Certificación' && a === 'En curso';
    return { de, a, fecha: en(desde), ...(retorno && { motivo: t('Falló una prueba de certificación') }) };
  });
}

export const redmine = (t: Adorno) => ({
  proyectos: PROYECTOS.map(([, codigoPoa, modulo, nombre], i) => ({
    codigoPoa,
    nombre: t(nombre),
    modulo,
    prioridad: i + 1,
    fechaInicio: '2026-10-01',
    fechaFin: '2027-03-31',
    enlaceOrigen: `https://redmine.example/projects/${codigoPoa.toLowerCase()}`,
  })),
  historias: PROYECTOS.map(([codigoSpec, codigoPoa]) => ({
    codigoSpec,
    tipo: codigoSpec.startsWith('REQ') ? 'REQ' : 'INI.TI',
    codigoPoa,
    // La última, sin horas ni fecha.
    ...(codigoSpec !== 'INI.TI-202' && { horasEstimadas: 80, fechaCompromiso: '2026-12-31' }),
    enlaceOrigen: `https://redmine.example/versions/${codigoSpec}`,
  })),
  tareas: TAREAS.map((tarea) => ({
    codigoIssue: `#${tarea.id}`,
    codigoSpec: tarea.spec,
    asunto: t(tarea.asunto),
    esIncidente: false,
    usuarioAsignado: tarea.dev,
    nivelComplejidad: tarea.id === 101 ? undefined : tarea.nivel,
    estado: tarea.visitas[tarea.visitas.length - 1][0],
    porcentajeReportado: tarea.reportado,
    horasEstimadas: tarea.horas,
    fechaInicio: en(tarea.visitas[0][1]),
    predecesoras: tarea.predecesoras ?? [],
    referenciaGlpi: tarea.glpi,
    cambiosEstado: cambios(tarea.visitas, t),
    enlaceOrigen: `https://redmine.example/issues/${tarea.id}`,
  })),
  usuarios: PERSONAS.map((nombre, i) => ({ usuario: `DEV-0${i + 1}`, nombre: `Persona Ficticia ${nombre}` })),
});

/** Ticket, asunto, módulo, técnico, crítico y horas anotadas a mano. */
const INCIDENTES: [string, string, string, string | null, boolean, number | null][] = [
  ['9101', 'Caída del servicio de pagos', 'SWI', 'DEV-01', true, null],
  ['9102', 'La banca móvil no muestra saldos', 'Canales Electrónicos', 'DEV-01', false, null],
  ['9103', 'Lentitud del conmutador', 'FitSwitch', 'DEV-01', false, 6],
  ['9104', 'Error al descargar comprobantes', 'Canales Electrónicos', 'DEV-02', false, null],
  ['9105', 'Transferencias duplicadas', 'SWI', 'DEV-02', false, 8],
  ['9106', 'No se desembolsan créditos', 'Crédito', 'DEV-03', true, null],
  ['9107', 'Tabla de amortización incorrecta', 'Crédito', 'DEV-03', false, 8],
  ['9108', 'Rechazo de tarjetas', 'FitSwitch', 'DEV-04', true, null],
  // Sin responsable.
  ['9109', 'Reporte de cierre incompleto', 'SWI', null, false, 7],
];

export const glpi = (t: Adorno) => ({
  incidentes: INCIDENTES.map(([codigoGlpi, asunto, modulo, usuarioTecnico, critico, horas]) => ({
    codigoGlpi,
    asunto: t(asunto),
    critico,
    prioridad: critico ? 1 : 3,
    activo: true,
    usuarioTecnico,
    modulo,
    horasEstimadasManual: horas,
    abiertoEn: en('12-14'),
    enlaceOrigen: `https://glpi.example/front/ticket.form.php?id=${codigoGlpi}`,
  })),
});

/** Commit, tarea, mensaje, autor, revisor y estado de su solicitud de fusión. */
const COMMITS: [string, number, string, string, string | null, 'abierta' | 'fusionada' | 'cerrada'][] = [
  ['c0de104', 104, 'feat(#104): validar el inicio de sesión', 'DEV-05', 'DEV-03', 'cerrada'],
  ['c0de105', 105, 'feat(#105): regla por monto inusual', 'DEV-06', 'DEV-01', 'abierta'],
  ['c0de106', 106, 'feat(#106): bloqueo preventivo', 'DEV-06', 'DEV-02', 'abierta'],
  ['c0de107', 107, 'feat(#107): archivo de acreditación', 'DEV-05', 'DEV-06', 'fusionada'],
  // Autor distinto del asignado.
  ['c0de108', 108, 'feat(#108): nueva versión', 'DEV-06', null, 'fusionada'],
  // Sin tipo.
  ['c0de109', 109, 'ajustes del monitoreo #109', 'DEV-06', 'DEV-04', 'abierta'],
];

/** Trabajo en código sin tarea (RF-021). */
const SUELTO = { hash: 'c0de201', repositorio: 'canales/movil', rama: 'hotfix/conciliacion-ficticia' };

const enlaceCommit = (repositorio: string, hash: string) =>
  `https://gitlab.example/${repositorio}/-/commit/${hash}`;

export const gitlab = (t: Adorno) => ({
  ramas: [
    ...COMMITS.map(([, id]) => ({
      repositorio: repositorioDe(id),
      nombre: t(`feature/${id}`),
      activa: true,
    })),
    { repositorio: SUELTO.repositorio, nombre: t(SUELTO.rama), activa: true },
  ],
  commits: [
    ...COMMITS.map(([hash, id, mensaje, usuarioAutor]) => ({
      hash,
      repositorio: repositorioDe(id),
      rama: t(`feature/${id}`),
      mensaje: t(mensaje),
      usuarioAutor,
      fecha: en('12-15'),
      enlaceOrigen: enlaceCommit(repositorioDe(id), hash),
    })),
    {
      hash: SUELTO.hash,
      repositorio: SUELTO.repositorio,
      rama: t(SUELTO.rama),
      mensaje: t('fix: conciliación urgente'),
      usuarioAutor: 'DEV-06',
      fecha: en('12-17'),
      enlaceOrigen: enlaceCommit(SUELTO.repositorio, SUELTO.hash),
    },
  ],
  solicitudesFusion: COMMITS.map(([, id, , , revisor, estado]) => ({
    codigo: `MR-${id}`,
    repositorio: repositorioDe(id),
    rama: t(`feature/${id}`),
    titulo: t(tareaDe(id).asunto),
    estado,
    aprobada: estado === 'fusionada',
    revisores: revisor ? [revisor] : [],
    validaciones: estado === 'fusionada' ? 'exitosa' : 'pendiente',
  })),
});

/** Análisis, tarea, commit, fallas críticas, vulnerabilidades y fecha. */
const ANALISIS: [string, number, string, number, number, string][] = [
  ['AN-105', 105, 'c0de105', 1, 2, '12-11'],
  ['AN-107', 107, 'c0de107', 0, 0, '12-15'],
];

export const sonarqube = (t: Adorno) => ({
  analisis: ANALISIS.map(([codigoAnalisis, id, hashCommit, bugsCriticos, vulnerabilidades, dia]) => ({
    codigoAnalisis,
    repositorio: repositorioDe(id),
    rama: t(`feature/${id}`),
    codigoSolicitudFusion: `MR-${id}`,
    hashCommit,
    bugsCriticos,
    vulnerabilidades,
    fechaInspeccion: en(dia),
    enlaceOrigen: `https://sonarqube.example/dashboard?id=${codigoAnalisis}`,
  })),
});
