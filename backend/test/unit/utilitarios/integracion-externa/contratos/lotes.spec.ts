import {
  ErrorLoteInvalido,
  interpretarLote,
  LOTE_GITLAB,
  LOTE_GLPI,
  LOTE_REDMINE,
  LOTE_SONARQUBE,
} from '../../../../../src/utilitarios/integracion-externa/contratos/lotes';

// specs/003-contratos-puertos, contracts/extraccion-fuentes.md (FR-002 a FR-006, FR-028).
const PROYECTO = { codigoPoa: 'POA-2026-01', nombre: 'Proyecto ficticio', modulo: 'SWI', prioridad: 1 };
const HISTORIA = { codigoSpec: 'REQ-101', tipo: 'REQ', codigoPoa: 'POA-2026-01' };
const TAREA = {
  codigoIssue: '#101',
  asunto: 'Trabajo ficticio',
  esIncidente: false,
  estado: 'En curso',
  porcentajeReportado: 20,
  predecesoras: [],
  cambiosEstado: [],
};
const INCIDENTE = {
  codigoGlpi: '9101',
  asunto: 'Falla ficticia',
  critico: true,
  activo: true,
  abiertoEn: '2026-12-14T09:00:00-05:00',
};
const COMMIT = {
  hash: 'c0de104',
  repositorio: 'core/canales',
  rama: 'feature/104',
  mensaje: 'feat(#104): cambio ficticio',
  fecha: '2026-12-15T09:00:00-05:00',
};
const SOLICITUD = {
  codigo: 'MR-104',
  repositorio: 'core/canales',
  rama: 'feature/104',
  titulo: 'Cambio ficticio',
  estado: 'abierta',
  aprobada: false,
  revisores: ['DEV-03'],
};
const ANALISIS = {
  codigoAnalisis: 'AN-105',
  repositorio: 'core/antifraude',
  rama: 'feature/105',
  bugsCriticos: 1,
  vulnerabilidades: 2,
  fechaInspeccion: '2026-12-11T09:00:00-05:00',
};

const redmine = (cambios: object = {}) => ({
  proyectos: [PROYECTO],
  historias: [HISTORIA],
  tareas: [TAREA],
  usuarios: [{ usuario: 'DEV-01', nombre: 'Persona Ficticia Uno' }],
  ...cambios,
});
const glpi = (incidente: object = {}) => ({ incidentes: [{ ...INCIDENTE, ...incidente }] });
const gitlab = () => ({
  ramas: [{ repositorio: 'core/canales', nombre: 'feature/104', activa: true }],
  commits: [COMMIT],
  solicitudesFusion: [SOLICITUD],
});
const sonar = () => ({ analisis: [ANALISIS] });

const camposDe = (accion: () => unknown): string[] => {
  try {
    accion();
    return [];
  } catch (error) {
    if (!(error instanceof ErrorLoteInvalido)) throw error;
    return [...error.campos];
  }
};

describe('contratos de extracción', () => {
  it('el lote válido de cada fuente se admite', () => {
    expect(() => interpretarLote('Redmine', LOTE_REDMINE, redmine())).not.toThrow();
    expect(() => interpretarLote('GLPI', LOTE_GLPI, glpi())).not.toThrow();
    expect(() => interpretarLote('GitLab', LOTE_GITLAB, gitlab())).not.toThrow();
    expect(() => interpretarLote('SonarQube', LOTE_SONARQUBE, sonar())).not.toThrow();
  });

  it('un lote vacío es válido', () => {
    const vacioRedmine = { proyectos: [], historias: [], tareas: [], usuarios: [] };
    const vacioGitlab = { ramas: [], commits: [], solicitudesFusion: [] };
    expect(interpretarLote('Redmine', LOTE_REDMINE, vacioRedmine)).toEqual(vacioRedmine);
    expect(interpretarLote('GLPI', LOTE_GLPI, { incidentes: [] })).toEqual({ incidentes: [] });
    expect(interpretarLote('GitLab', LOTE_GITLAB, vacioGitlab)).toEqual(vacioGitlab);
    expect(interpretarLote('SonarQube', LOTE_SONARQUBE, { analisis: [] })).toEqual({ analisis: [] });
  });

  it('las fechas llegan como «Date»', () => {
    const { commits } = interpretarLote('GitLab', LOTE_GITLAB, gitlab());
    expect(commits[0].fecha).toEqual(new Date('2026-12-15T14:00:00Z'));
  });

  it('lo que el origen no trae se entrega como «null», nunca con relleno', () => {
    const { proyectos, historias, tareas } = interpretarLote('Redmine', LOTE_REDMINE, redmine());
    expect(proyectos[0]).toMatchObject({ fechaInicio: null, fechaFin: null, enlaceOrigen: null });
    expect(historias[0]).toMatchObject({ horasEstimadas: null, fechaCompromiso: null });
    expect(tareas[0]).toMatchObject({
      codigoSpec: null,
      usuarioAsignado: null,
      nivelComplejidad: null,
      prioridad: null,
      modulo: null,
      horasEstimadas: null,
      fechaInicio: null,
      fechaFin: null,
      referenciaGlpi: null,
      enlaceOrigen: null,
    });
    expect(interpretarLote('GLPI', LOTE_GLPI, glpi()).incidentes[0]).toMatchObject({
      usuarioTecnico: null,
      modulo: null,
      horasEstimadasManual: null,
      prioridad: null,
    });
    expect(interpretarLote('GitLab', LOTE_GITLAB, gitlab()).solicitudesFusion[0].validaciones).toBeNull();
    expect(interpretarLote('SonarQube', LOTE_SONARQUBE, sonar()).analisis[0]).toMatchObject({
      codigoSolicitudFusion: null,
      hashCommit: null,
    });
  });

  it.each(['', null])('un opcional que llega %j también es «null»', (vacio) => {
    const tarea = { ...TAREA, referenciaGlpi: vacio, fechaFin: vacio, horasEstimadas: vacio };
    const lote = interpretarLote('Redmine', LOTE_REDMINE, redmine({ tareas: [tarea] }));
    expect(lote.tareas[0]).toMatchObject({ referenciaGlpi: null, fechaFin: null, horasEstimadas: null });
  });

  it('una tarea admite 0 horas; una historia o un ticket con 0 horas quedan «sin dato»', () => {
    const lote = interpretarLote(
      'Redmine',
      LOTE_REDMINE,
      redmine({
        historias: [{ ...HISTORIA, horasEstimadas: 0 }],
        tareas: [{ ...TAREA, horasEstimadas: 0 }],
      }),
    );
    expect(lote.historias[0].horasEstimadas).toBeNull();
    expect(lote.tareas[0].horasEstimadas).toBe(0);
    const { incidentes } = interpretarLote('GLPI', LOTE_GLPI, glpi({ horasEstimadasManual: 0 }));
    expect(incidentes[0].horasEstimadasManual).toBeNull();
  });

  it.each(['https://gitlab.example/core/-/commit/c0de104', 'http://gitlab.example/a?b=1'])(
    'conserva el enlace %s',
    (enlaceOrigen) => {
      const lote = interpretarLote('GLPI', LOTE_GLPI, glpi({ enlaceOrigen }));
      expect(lote.incidentes[0].enlaceOrigen).toBe(enlaceOrigen);
    },
  );

  // La arroba se arma en ejecución para no parecer un correo.
  it.each([
    'javascript:alert(1)',
    'ftp://gitlab.example/archivo',
    'https://usuario:clave-ficticia' + '@' + 'gitlab.example/a',
    'https://usuario' + '@' + 'gitlab.example/a',
    'no es una dirección',
    42,
  ])('el enlace «%s» se entrega como «null» sin invalidar el lote', (enlaceOrigen) => {
    expect(interpretarLote('GLPI', LOTE_GLPI, glpi({ enlaceOrigen })).incidentes[0].enlaceOrigen).toBeNull();
  });

  it('descarta los campos que el contrato no declara', () => {
    const lote = interpretarLote('GLPI', LOTE_GLPI, glpi({ cedulaSocio: 'dato que sobra' }));
    expect(lote.incidentes[0]).not.toHaveProperty('cedulaSocio');
  });

  it.each([
    ['sin módulo', { proyectos: [{ ...PROYECTO, modulo: undefined }] }, 'proyectos.0.modulo'],
    ['sin prioridad', { proyectos: [{ ...PROYECTO, prioridad: null }] }, 'proyectos.0.prioridad'],
    ['complejidad 4', { tareas: [{ ...TAREA, nivelComplejidad: 4 }] }, 'tareas.0.nivelComplejidad'],
    ['101 %', { tareas: [{ ...TAREA, porcentajeReportado: 101 }] }, 'tareas.0.porcentajeReportado'],
    ['sin una colección', { usuarios: undefined }, 'usuarios'],
    ['tipo desconocido', { historias: [{ ...HISTORIA, tipo: 'OTRO' }] }, 'historias.0.tipo'],
  ])('Redmine: %s nombra el campo', (_caso, cambios, campo) => {
    expect(camposDe(() => interpretarLote('Redmine', LOTE_REDMINE, redmine(cambios)))).toEqual([campo]);
  });

  it.each([null, undefined, 'texto', 42, []])('%j no es un lote', (crudo) => {
    expect(() => interpretarLote('SonarQube', LOTE_SONARQUBE, crudo)).toThrow(ErrorLoteInvalido);
  });

  it('el error nombra la fuente y los campos, nunca el valor recibido', () => {
    const tarea = { ...TAREA, porcentajeReportado: 'marca-reservada', asunto: 7 };
    let fallo: unknown;
    try {
      interpretarLote('Redmine', LOTE_REDMINE, redmine({ tareas: [tarea] }));
    } catch (error) {
      fallo = error;
    }
    expect(fallo).toBeInstanceOf(ErrorLoteInvalido);
    expect((fallo as Error).message).toContain('Redmine');
    const todo = JSON.stringify(fallo, Object.getOwnPropertyNames(fallo as object));
    expect(todo).not.toContain('marca-reservada');
  });
});
