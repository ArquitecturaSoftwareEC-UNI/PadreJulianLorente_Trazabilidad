// Contrato de specs/002-dominio-esquema-bd/contracts/puertos-persistencia.md: la misma batería para la implementación
// en memoria (unit) y la de PostgreSQL (integration).
import {
  ErrorConflictoConsolidacion,
  ErrorReferenciaInexistente,
} from '../../../../src/utilitarios/persistencia/errores';
import type {
  FiltroExpedientes,
  IRepositorioConsolidado,
  Repositorios,
} from '../../../../src/utilitarios/persistencia/repositorio.puerto';

export type AlmacenDePrueba = { almacen: IRepositorioConsolidado; cerrar: () => Promise<void> };

const FECHA = new Date('2026-12-01T13:00:00.000Z');
const fecha = (iso: string) => new Date(iso);

let secuencia = 0;
const nuevo = () => String(++secuencia);

/** Un registro ficticio de cada tabla, enlazados entre sí. */
function lote(n: string) {
  return {
    modulos: { codigoModulo: 'MOD-SWI', nombreCore: 'SWI' },
    proyectos: {
      codigoPoa: `POA-${n}`,
      codigoModulo: 'MOD-SWI',
      nombreProyecto: 'Proyecto ficticio',
      prioridadEstrategica: 1,
      avancePlanificadoVsReal: null,
      fechaInicio: FECHA,
      fechaFin: null,
      enlaceOrigen: 'https://origen.example/ficticio',
    },
    historias: {
      codigoSpec: `REQ-${n}`,
      codigoPoa: `POA-${n}`,
      tipoRequerimiento: 'REQ_Requerimiento',
      horasEstimadasBase: 16.5,
      fechaCompromiso: FECHA,
      porcentajeCumplimiento: null,
      enlaceOrigen: 'https://origen.example/ficticio',
    },
    desarrolladores: {
      codigoDesarrollador: `DEV-${n}`,
      nombreCompleto: 'Persona Ficticia',
      capacidadBaseSemanal: 40,
      horasEfectivasSemana: null,
      semaforo: null,
    },
    tareas: {
      codigoIssue: `#${n}`,
      codigoSpec: `REQ-${n}`,
      codigoDesarrolladorAsignado: `DEV-${n}`,
      complejidad: 'Media_5pts',
      etapaActual: '2_Desarrollo',
      porcentajeReportado: 40,
      avanceRealVerificado: null,
      asunto: 'Trabajo ficticio',
      horasEstimadas: 12.5,
      fechaInicio: FECHA,
      fechaFin: null,
      predecesoras: ['#previa-1', '#previa-2'],
      enlaceOrigen: 'https://origen.example/ficticio',
    },
    expedientes: {
      llaveNaturalCompuesta: `tarea:#${n}`,
      codigoExpediente: `EXP-${n}`,
      codigoModulo: 'MOD-SWI',
      codigoIssue: `#${n}`,
      estadoSincronizacion: 'ConsolidadoCompleto',
      anonimizadoLopdp: true,
      tieneBrechaEvidencia: false,
      codigoExpedienteReemplazo: null,
    },
    actividades: {
      hashCommit: `commit-${n}`,
      codigoIssue: `#${n}`,
      codigoExpediente: null,
      ramaActiva: `feature/${n}`,
      codigoMergeRequest: null,
      tipoCommit: 'feat',
      mrAprobado: false,
      pipelineCicdExitoso: false,
      repositorio: 'core/ficticio',
      revisionPendiente: true,
      enlaceOrigen: 'https://origen.example/ficticio',
    },
    participantes: { hashCommit: `commit-${n}`, codigoDesarrollador: `DEV-${n}`, rol: 'autor' },
    incidentes: {
      codigoGlpi: `GLPI-${n}`,
      codigoIssue: `#${n}`,
      codigoExpediente: null,
      codigoDesarrollador: `DEV-${n}`,
      esCriticoCoreFinanciero: true,
      activo: true,
      horasEstimadasManual: 6,
      asunto: 'Falla ficticia',
      enlaceOrigen: 'https://origen.example/ficticio',
    },
    reportesCalidad: {
      codigoAnalisis: `AN-${n}`,
      hashCommit: `commit-${n}`,
      bugsCriticosAbiertos: 0,
      vulnerabilidadesAbiertas: 1,
      fechaInspeccion: FECHA,
      enlaceOrigen: 'https://origen.example/ficticio',
    },
    hitos: {
      codigoExpediente: `EXP-${n}`,
      etapaOficial: '3_Certificacion',
      fechaHoraIngreso: FECHA,
      fechaHoraSalida: null,
      diasHabilesPermanencia: null,
    },
    retornos: {
      codigoRetorno: `RET-${n}`,
      codigoExpediente: `EXP-${n}`,
      etapaHito: '3_Certificacion',
      fechaHoraIngresoHito: FECHA,
      etapaOrigenRechazo: '3_Certificacion',
      motivoRechazo: 'Prueba ficticia fallida',
      fechaHoraRetorno: FECHA,
      penalizacionCalidad: -10,
    },
    indicadores: {
      codigoIndicador: `IND-${n}`,
      codigoExpediente: `EXP-${n}`,
      pesoAvanceReal: 70,
      pesoCalidadTecnica: 30,
      puntajeEficiencia: 97,
      huellaInmutable: `huella-${n}`,
      versionFormula: 'D-01',
      entradas: { avanceReal: 100, avancePlanificado: 100, retornos: 1, hallazgos: 0 },
    },
    indicadoresRetornos: { codigoIndicador: `IND-${n}`, codigoRetorno: `RET-${n}` },
    indicadoresReportesCalidad: { codigoIndicador: `IND-${n}`, codigoAnalisis: `AN-${n}` },
    alertas: {
      codigoAlerta: `AL-${n}`,
      codigoExpediente: `EXP-${n}`,
      etapaHito: '3_Certificacion',
      fechaHoraIngresoHito: FECHA,
      codigoDesarrollador: `DEV-${n}`,
      gestionadaPor: null,
      gestionadaEn: null,
      motivo: 'RetornoPorFallo',
      mensajeEjecutivoClaro: 'Mensaje ficticio',
      estado: 'Emitida',
      emitidaEn: FECHA,
      claveAntispam: `antispam-${n}`,
      criticidad: 'Alta',
      codigoModulo: 'MOD-SWI',
    },
    despachos: {
      codigoDespacho: `DES-${n}`,
      codigoAlerta: `AL-${n}`,
      canal: 'CanalMensajeriaCorporativo',
      destinatarioInstitucional: 'jefatura-ficticia',
      cifradoTlsMinimo12: true,
      resultadoEntrega: 'Enviada',
      registradoEn: FECHA,
    },
    usuarios: { usuarioInstitucional: `pmo-${n}`, rolAutorizado: 'PMO', filtrosCombinadosActivos: null },
    reportes: {
      codigoInforme: `REP-${n}`,
      usuarioInstitucional: `pmo-${n}`,
      periodoTrimestre: '2026-T4',
      totalProyectosPoa: 1,
      totalRequerimientosReq: 1,
      totalIniciativasIniTi: 0,
      totalIncidentesGlpi: 1,
      porcentajeCumplimiento: 87.5,
      certificacionesATiempo: 1,
      certificacionesAtrasadas: 0,
    },
    reportesIndicadores: { codigoInforme: `REP-${n}`, codigoIndicador: `IND-${n}` },
  };
}

type Lote = ReturnType<typeof lote>;
type Tabla = keyof Lote;

// En el orden en que se pueden guardar, con los campos de su llave natural.
const TABLAS: [Tabla, string[]][] = [
  ['modulos', ['codigoModulo']],
  ['proyectos', ['codigoPoa']],
  ['historias', ['codigoSpec']],
  ['desarrolladores', ['codigoDesarrollador']],
  ['tareas', ['codigoIssue']],
  ['expedientes', ['llaveNaturalCompuesta']],
  ['actividades', ['hashCommit']],
  ['participantes', ['hashCommit', 'codigoDesarrollador', 'rol']],
  ['incidentes', ['codigoGlpi']],
  ['reportesCalidad', ['codigoAnalisis']],
  ['hitos', ['codigoExpediente', 'etapaOficial', 'fechaHoraIngreso']],
  ['retornos', ['codigoRetorno']],
  ['indicadores', ['codigoIndicador']],
  ['indicadoresRetornos', ['codigoIndicador', 'codigoRetorno']],
  ['indicadoresReportesCalidad', ['codigoIndicador', 'codigoAnalisis']],
  ['alertas', ['codigoAlerta']],
  ['despachos', ['codigoDespacho']],
  ['usuarios', ['usuarioInstitucional']],
  ['reportes', ['codigoInforme']],
  ['reportesIndicadores', ['codigoInforme', 'codigoIndicador']],
];
const SOLO_INSERCION: Tabla[] = [
  'indicadores',
  'indicadoresRetornos',
  'indicadoresReportesCalidad',
  'despachos',
];
const MUTABLES_SIN_FECHA_DE_CAMBIO: Tabla[] = ['participantes', 'reportesIndicadores'];

/** Acceso uniforme a cualquier repositorio para recorrer las tablas. */
type Cualquiera = {
  guardar?: (registro: object) => Promise<void>;
  insertar?: (registro: object) => Promise<boolean>;
  listar: (criterio?: object, pagina?: object) => Promise<Record<string, unknown>[]>;
  buscar: (clave: unknown) => Promise<Record<string, unknown> | null>;
};
const repositorio = (repositorios: Repositorios, tabla: Tabla) =>
  repositorios[tabla] as unknown as Cualquiera;

async function escribir(repositorios: Repositorios, tabla: Tabla, registro: object) {
  const destino = repositorio(repositorios, tabla);
  if (destino.guardar) await destino.guardar(registro);
  else await destino.insertar!(registro);
}

async function guardarLote(repositorios: Repositorios, datos: Lote) {
  for (const [tabla] of TABLAS) await escribir(repositorios, tabla, datos[tabla]);
}

/** La llave natural de un registro, como la recibe «buscar». */
function claveDe(tabla: Tabla, datos: Lote): unknown {
  const registro = datos[tabla] as Record<string, unknown>;
  const [, campos] = TABLAS.find(([nombre]) => nombre === tabla)!;
  return campos.length === 1
    ? registro[campos[0]]
    : Object.fromEntries(campos.map((campo) => [campo, registro[campo]]));
}

async function guardados(repositorios: Repositorios, tabla: Tabla, datos: Lote) {
  const registro = datos[tabla] as Record<string, unknown>;
  const [, campos] = TABLAS.find(([nombre]) => nombre === tabla)!;
  const igual = Object.fromEntries(campos.map((campo) => [campo, registro[campo]]));
  return repositorio(repositorios, tabla).listar({ igual });
}

export function probarContrato(nombre: string, preparar: () => Promise<AlmacenDePrueba>) {
  describe(`contrato de persistencia: ${nombre}`, () => {
    let prueba: AlmacenDePrueba;
    let almacen: IRepositorioConsolidado;
    let r: Repositorios;

    beforeAll(async () => {
      prueba = await preparar();
      almacen = prueba.almacen;
      r = almacen.repositorios;
      await r.modulos.guardar({ codigoModulo: 'MOD-SWI', nombreCore: 'SWI' });
    }, 120_000);
    afterAll(async () => prueba.cerrar(), 60_000);

    const esperarSin = async (datos: Lote) => {
      for (const [tabla] of TABLAS.slice(1)) {
        expect([tabla, await guardados(r, tabla, datos)]).toEqual([tabla, []]);
      }
    };

    describe('1. guardar el mismo registro tres veces deja uno', () => {
      it('en las 20 tablas del lote, leído tal como se guardó (incluidas las columnas †)', async () => {
        const datos = lote(nuevo());
        for (let vez = 0; vez < 3; vez++) await guardarLote(r, datos);
        for (const [tabla] of TABLAS) {
          const filas = await guardados(r, tabla, datos);
          expect([tabla, filas.length]).toEqual([tabla, 1]);
          expect(filas[0]).toMatchObject(datos[tabla]);
          expect(await repositorio(r, tabla).buscar(claveDe(tabla, datos))).toEqual(filas[0]);
          expect(filas[0].creadoEn).toBeInstanceOf(Date);
        }
      });

      it('repetir sin cambios no mueve la fecha de actualización; un cambio sí', async () => {
        const n = nuevo();
        const datos = lote(n);
        await guardarLote(r, datos);
        const fechas = async () => {
          const lista: unknown[] = [];
          for (const [tabla] of TABLAS) lista.push((await guardados(r, tabla, datos))[0].actualizadoEn);
          return lista;
        };
        const antes = await fechas();
        TABLAS.forEach(([tabla], i) => {
          const sinFecha = SOLO_INSERCION.includes(tabla) || MUTABLES_SIN_FECHA_DE_CAMBIO.includes(tabla);
          expect([tabla, antes[i] instanceof Date]).toEqual([tabla, !sinFecha]);
        });
        await new Promise((fin) => setTimeout(fin, 20));
        // Otros objetos con los mismos valores: las listas se comparan por contenido.
        await guardarLote(r, lote(n));
        expect(await fechas()).toEqual(antes);

        await r.tareas.guardar({ ...datos.tareas, porcentajeReportado: 55, codigoSpec: null });
        const tarea = await r.tareas.buscar(datos.tareas.codigoIssue);
        expect(tarea).toMatchObject({ porcentajeReportado: 55, codigoSpec: null });
        expect(tarea!.actualizadoEn!.getTime()).toBeGreaterThan(
          (antes[TABLAS.findIndex(([t]) => t === 'tareas')] as Date).getTime(),
        );
        expect(await guardados(r, 'tareas', datos)).toHaveLength(1);
      });

      it('buscar una llave que no existe devuelve null', async () => {
        await expect(r.tareas.buscar('#no-existe')).resolves.toBeNull();
      });
    });

    describe('2. una transacción guarda todo o nada', () => {
      it('si el trabajo termina, queda todo y devuelve su resultado', async () => {
        const datos = lote(nuevo());
        const resultado = await almacen.enTransaccion(async (tx) => {
          await guardarLote(tx, datos);
          return tx.tareas.buscar(datos.tareas.codigoIssue);
        });
        expect(resultado).toMatchObject(datos.tareas);
        expect(await guardados(r, 'despachos', datos)).toHaveLength(1);
      });

      it('si el trabajo lanza, no queda nada', async () => {
        const datos = lote(nuevo());
        await expect(
          almacen.enTransaccion(async (tx) => {
            await guardarLote(tx, datos);
            throw new Error('fallo ficticio');
          }),
        ).rejects.toThrow('fallo ficticio');
        await esperarSin(datos);
      });

      it.each([
        [
          'de unicidad',
          (d: Lote) => ({ ...d.expedientes, llaveNaturalCompuesta: 'otra', codigoExpediente: 'X' }),
        ],
        ['de una regla', (d: Lote) => ({ ...d.expedientes, estadoSincronizacion: 'Inventado' })],
      ])('un conflicto %s revierte el lote entero', async (_tipo, romper) => {
        const datos = lote(nuevo());
        await expect(
          almacen.enTransaccion(async (tx) => {
            await guardarLote(tx, datos);
            await tx.expedientes.guardar(romper(datos));
          }),
        ).rejects.toBeInstanceOf(ErrorConflictoConsolidacion);
        await esperarSin(datos);
      });

      it('un conflicto que el trabajo ignora también revierte el lote', async () => {
        const datos = lote(nuevo());
        await expect(
          almacen.enTransaccion(async (tx) => {
            await guardarLote(tx, datos);
            await tx.tareas.guardar({ ...datos.tareas, etapaActual: 'Pruebas' }).catch(() => undefined);
          }),
        ).rejects.toBeInstanceOf(ErrorConflictoConsolidacion);
        await esperarSin(datos);
      });
    });

    describe('3. el historial solo se inserta y se lee', () => {
      it.each(SOLO_INSERCION)('%s no ofrece guardar, e insertar no modifica', async (tabla) => {
        const datos = lote(nuevo());
        await guardarLote(r, datos);
        const destino = repositorio(r, tabla);
        expect(destino.guardar).toBeUndefined();
        const [antes] = await guardados(r, tabla, datos);
        await expect(destino.insertar!(datos[tabla])).resolves.toBe(false);
        expect(await guardados(r, tabla, datos)).toEqual([antes]);
      });

      it('insertar devuelve true la primera vez y false si ya existe el mismo cálculo', async () => {
        const datos = lote(nuevo());
        await guardarLote(r, datos);
        const otro = { ...datos.indicadores, codigoIndicador: `IND-${nuevo()}`, huellaInmutable: nuevo() };
        await expect(r.indicadores.insertar(otro)).resolves.toBe(true);
        // Mismo expediente y misma huella, o mismo código: es el mismo cálculo.
        await expect(r.indicadores.insertar({ ...otro, codigoIndicador: 'IND-repetido' })).resolves.toBe(
          false,
        );
        await expect(r.indicadores.insertar({ ...otro, puntajeEficiencia: 1 })).resolves.toBe(false);
        expect(await r.indicadores.buscar(otro.codigoIndicador)).toMatchObject(otro);
      });
    });

    describe('4 y reglas: lo que la base rechaza, la memoria también', () => {
      const INVALIDOS: [string, Tabla, object][] = [
        ['expediente sin anonimizar', 'expedientes', { anonimizadoLopdp: false }],
        ['estado de sincronización', 'expedientes', { estadoSincronizacion: 'x' }],
        ['reemplazo con tarea', 'expedientes', { codigoExpedienteReemplazo: 'EXP-ancla' }],
        ['módulo financiero', 'modulos', { codigoModulo: 'MOD-X', nombreCore: 'x' }],
        ['tipo de requerimiento', 'historias', { tipoRequerimiento: 'x' }],
        ['horas estimadas en cero', 'historias', { horasEstimadasBase: 0 }],
        ['cumplimiento', 'historias', { porcentajeCumplimiento: 101 }],
        ['capacidad', 'desarrolladores', { capacidadBaseSemanal: 30 }],
        ['semáforo', 'desarrolladores', { semaforo: 'x' }],
        ['complejidad', 'tareas', { complejidad: 'x' }],
        ['etapa', 'tareas', { etapaActual: 'x' }],
        ['porcentaje reportado', 'tareas', { porcentajeReportado: -1 }],
        ['avance verificado', 'tareas', { avanceRealVerificado: 101 }],
        ['tipo de commit', 'actividades', { tipoCommit: 'x' }],
        ['actividad con tarea y expediente', 'actividades', { codigoExpediente: 'EXP-ancla' }],
        ['rol de participante', 'participantes', { rol: 'x' }],
        ['incidente con tarea y expediente', 'incidentes', { codigoExpediente: 'EXP-ancla' }],
        ['horas manuales en cero', 'incidentes', { horasEstimadasManual: 0 }],
        ['horas de tarea negativas', 'tareas', { horasEstimadas: -1 }],
        ['criticidad', 'alertas', { criticidad: 'x' }],
        ['bugs negativos', 'reportesCalidad', { bugsCriticosAbiertos: -1 }],
        ['vulnerabilidades negativas', 'reportesCalidad', { vulnerabilidadesAbiertas: -1 }],
        ['etapa del hito', 'hitos', { etapaOficial: 'x' }],
        ['salida antes del ingreso', 'hitos', { fechaHoraSalida: fecha('2020-01-01T00:00:00Z') }],
        ['días negativos', 'hitos', { diasHabilesPermanencia: -1 }],
        ['dos hitos abiertos', 'hitos', { fechaHoraIngreso: fecha('2026-12-02T00:00:00Z') }],
        ['etapa de origen', 'retornos', { etapaOrigenRechazo: 'x' }],
        ['penalización positiva', 'retornos', { penalizacionCalidad: 10 }],
        ['retorno repetido en la misma fecha', 'retornos', { codigoRetorno: 'RET-otro' }],
        [
          'puntaje',
          'indicadores',
          { codigoIndicador: 'IND-x1', huellaInmutable: 'x1', puntajeEficiencia: 101 },
        ],
        [
          'pesos que no suman 100',
          'indicadores',
          { codigoIndicador: 'IND-x2', huellaInmutable: 'x2', pesoAvanceReal: 80 },
        ],
        ['motivo', 'alertas', { motivo: 'x' }],
        ['estado de alerta', 'alertas', { estado: 'x' }],
        ['gestión sin fecha', 'alertas', { gestionadaEn: FECHA }],
        ['canal', 'despachos', { codigoDespacho: 'DES-x1', canal: 'x' }],
        ['resultado de entrega', 'despachos', { codigoDespacho: 'DES-x2', resultadoEntrega: 'x' }],
        ['rol de usuario', 'usuarios', { rolAutorizado: 'x' }],
        ['cumplimiento del reporte', 'reportes', { porcentajeCumplimiento: -1 }],
        ['conteo negativo', 'reportes', { totalIncidentesGlpi: -1 }],
        ['segundo nombre de módulo', 'modulos', { codigoModulo: 'MOD-SWI-2' }],
      ];
      let datos: Lote;
      beforeAll(async () => {
        datos = lote(nuevo());
        await guardarLote(r, datos);
        await r.expedientes.guardar({
          ...datos.expedientes,
          llaveNaturalCompuesta: 'rama:ancla',
          codigoExpediente: 'EXP-ancla',
          codigoIssue: null,
        });
      });

      it.each(INVALIDOS)('%s', async (_regla, tabla, cambio) => {
        const registro = { ...datos[tabla], ...cambio };
        await expect(escribir(r, tabla, registro)).rejects.toBeInstanceOf(ErrorConflictoConsolidacion);
      });
    });

    describe('5. las referencias deben existir', () => {
      it.each([
        ['proyectos', { codigoPoa: 'POA-x', codigoModulo: 'MOD-fantasma' }],
        ['tareas', { codigoDesarrolladorAsignado: 'DEV-fantasma' }],
        ['incidentes', { codigoIssue: '#fantasma' }],
        ['hitos', { codigoExpediente: 'EXP-fantasma' }],
        ['retornos', { fechaHoraIngresoHito: fecha('2000-01-01T00:00:00Z') }],
        ['alertas', { etapaHito: null }],
        ['alertas', { codigoModulo: 'MOD-fantasma' }],
        ['reportesIndicadores', { codigoIndicador: 'IND-fantasma' }],
      ] as [Tabla, object][])('%s: se rechaza sin mostrar el valor', async (tabla, cambio) => {
        const datos = lote(nuevo());
        await guardarLote(r, datos);
        const intento = escribir(r, tabla, { ...datos[tabla], ...cambio });
        await expect(intento).rejects.toBeInstanceOf(ErrorReferenciaInexistente);
        await intento.catch((error: Error) => expect(error.message).not.toMatch(/fantasma|2000/));
      });
    });

    describe('línea base y lo que el origen no trae (D-09)', () => {
      it('lo opcional admite vacío y 0 horas es un dato, no una ausencia', async () => {
        const datos = lote(nuevo());
        await guardarLote(r, datos);
        const historia = { ...datos.historias, horasEstimadasBase: null, fechaCompromiso: null };
        const tarea = {
          ...datos.tareas,
          asunto: null,
          complejidad: null,
          horasEstimadas: 0,
          fechaInicio: null,
          predecesoras: [],
          enlaceOrigen: null,
        };
        const alerta = { ...datos.alertas, criticidad: null, codigoModulo: null };
        await r.historias.guardar(historia);
        await r.tareas.guardar(tarea);
        await r.alertas.guardar(alerta);
        await expect(r.historias.buscar(historia.codigoSpec)).resolves.toMatchObject(historia);
        await expect(r.tareas.buscar(tarea.codigoIssue)).resolves.toMatchObject(tarea);
        await expect(r.alertas.buscar(alerta.codigoAlerta)).resolves.toMatchObject(alerta);
      });

      it('las predecesoras guardadas no cambian si se altera la lista entregada o la leída', async () => {
        const datos = lote(nuevo());
        const entregadas = ['#a', '#b'];
        await guardarLote(r, datos);
        await r.tareas.guardar({ ...datos.tareas, predecesoras: entregadas });
        entregadas.push('#c');
        const leida = await r.tareas.buscar(datos.tareas.codigoIssue);
        leida!.predecesoras.push('#d');
        await expect(r.tareas.buscar(datos.tareas.codigoIssue)).resolves.toMatchObject({
          predecesoras: ['#a', '#b'],
        });
      });

      it('cambiar solo el orden de las predecesoras es un cambio, y se puede buscar por ellas', async () => {
        const n = nuevo();
        const datos = lote(n);
        const lista = [`#${n}-a`, `#${n}-b`];
        await guardarLote(r, datos);
        await r.tareas.guardar({ ...datos.tareas, predecesoras: lista });
        await r.tareas.guardar({ ...datos.tareas, predecesoras: [...lista].reverse() });
        await expect(r.tareas.listar({ igual: { predecesoras: lista } })).resolves.toEqual([]);
        await expect(
          r.tareas.listar({ igual: { predecesoras: [...lista].reverse() } }),
        ).resolves.toMatchObject([{ codigoIssue: datos.tareas.codigoIssue }]);
      });
    });

    describe('sincronización por fuente (RNF-008)', () => {
      const registro = {
        fuente: 'GitLab',
        ultimaConsolidacion: null,
        ultimoIntento: FECHA,
        resultadoUltimoIntento: 'EsperaAgotada',
        usaRespaldo: true,
      };

      it('hay una fila por fuente: guardar lo mismo no la mueve y un cambio la actualiza', async () => {
        await r.sincronizaciones.guardar(registro);
        const [antes] = await r.sincronizaciones.listar({ igual: { fuente: 'GitLab' } });
        expect(antes).toMatchObject(registro);
        await new Promise((fin) => setTimeout(fin, 20));
        await r.sincronizaciones.guardar({ ...registro });
        await expect(r.sincronizaciones.buscar('GitLab')).resolves.toEqual(antes);

        const exito = {
          ...registro,
          ultimaConsolidacion: FECHA,
          resultadoUltimoIntento: 'Exito',
          usaRespaldo: false,
        };
        await r.sincronizaciones.guardar(exito);
        await expect(r.sincronizaciones.listar()).resolves.toMatchObject([exito]);
      });

      it.each([{ fuente: 'Jira' }, { fuente: 'GLPI', resultadoUltimoIntento: 'Otro' }])(
        'rechaza %o',
        async (cambio) => {
          await expect(r.sincronizaciones.guardar({ ...registro, ...cambio })).rejects.toBeInstanceOf(
            ErrorConflictoConsolidacion,
          );
        },
      );

      it('entra en el «todo o nada» del lote', async () => {
        await expect(
          almacen.enTransaccion(async (tx) => {
            await tx.sincronizaciones.guardar({ ...registro, fuente: 'SonarQube' });
            throw new Error('fallo ficticio');
          }),
        ).rejects.toThrow('fallo ficticio');
        await expect(r.sincronizaciones.buscar('SonarQube')).resolves.toBeNull();
      });
    });

    describe('consultas', () => {
      let n: string;
      let datos: Lote;
      beforeAll(async () => {
        n = nuevo();
        datos = lote(n);
        await guardarLote(r, datos);
      });

      it('listar combina igualdades, también con valores vacíos', async () => {
        await r.actividades.guardar({
          ...datos.actividades,
          hashCommit: `suelto-${n}`,
          codigoIssue: null,
          ramaActiva: `suelta-${n}`,
        });
        const sueltas = await r.actividades.listar({
          igual: { codigoIssue: null, ramaActiva: `suelta-${n}` },
        });
        expect(sueltas.map((a) => a.hashCommit)).toEqual([`suelto-${n}`]);
        // Lo que necesita la carga laboral (022): incidentes activos de una persona, con sus columnas †.
        const activos = await r.incidentes.listar({
          igual: { codigoDesarrollador: `DEV-${n}`, activo: true },
        });
        expect(activos).toMatchObject([{ codigoGlpi: `GLPI-${n}`, horasEstimadasManual: 6 }]);
        const revisiones = await r.participantes.listar({
          igual: { codigoDesarrollador: `DEV-${n}`, rol: 'revisor' },
        });
        expect(revisiones).toEqual([]);
      });

      it('listar pagina en el orden de creación y admite rangos de fechas', async () => {
        const claves = [1, 2, 3].map((i) => `pag-${n}-${i}`);
        for (const claveAntispam of claves) {
          await r.alertas.guardar({
            ...datos.alertas,
            codigoAlerta: claveAntispam,
            claveAntispam: `pag-${n}`,
            emitidaEn: fecha(`2026-12-0${claveAntispam.slice(-1)}T00:00:00Z`),
          });
        }
        const igual = { claveAntispam: `pag-${n}` };
        const pagina = await r.alertas.listar({ igual }, { saltar: 1, limite: 1 });
        expect(pagina.map((a) => a.codigoAlerta)).toEqual([claves[1]]);
        const enRango = await r.alertas.listar({
          igual,
          rangos: {
            emitidaEn: { desde: fecha('2026-12-02T00:00:00Z'), hasta: fecha('2026-12-03T00:00:00Z') },
          },
        });
        expect(enRango.map((a) => a.codigoAlerta)).toEqual([claves[1], claves[2]]);
      });

      it('un rango al revés se rechaza, en listar y en filtrar', async () => {
        const alReves = { desde: fecha('2026-02-01T00:00:00Z'), hasta: fecha('2026-01-01T00:00:00Z') };
        await expect(r.alertas.listar({ rangos: { emitidaEn: alReves } })).rejects.toThrow(RangeError);
        await expect(r.expedientes.filtrar({ periodo: alReves })).rejects.toThrow(RangeError);
      });
    });

    describe('6. filtrar expedientes por desarrollador, módulo, etapa y periodo', () => {
      let n: string;
      let deTarea: string;
      let porCommit: string;
      let porTicket: string;
      const filtrar = async (filtro: FiltroExpedientes) =>
        (await r.expedientes.filtrar(filtro)).map((e) => e.codigoExpediente).sort();

      beforeAll(async () => {
        n = nuevo();
        const datos = lote(n);
        await guardarLote(r, datos);
        deTarea = datos.expedientes.codigoExpediente;
        await r.modulos.guardar({ codigoModulo: 'MOD-CRE', nombreCore: 'Credito' });
        // Dos expedientes sin tarea, de la misma persona: uno por autoría de un commit y otro por un ticket.
        porCommit = `EXP-commit-${n}`;
        porTicket = `EXP-ticket-${n}`;
        for (const [codigoExpediente, codigoModulo] of [
          [porCommit, 'MOD-SWI'],
          [porTicket, 'MOD-CRE'],
        ]) {
          await r.expedientes.guardar({
            ...datos.expedientes,
            llaveNaturalCompuesta: codigoExpediente,
            codigoExpediente,
            codigoModulo,
            codigoIssue: null,
            estadoSincronizacion: 'TrabajoSinTrazabilidad',
          });
        }
        await r.actividades.guardar({
          ...datos.actividades,
          hashCommit: `huerfano-${n}`,
          codigoIssue: null,
          codigoExpediente: porCommit,
        });
        await r.participantes.guardar({ ...datos.participantes, hashCommit: `huerfano-${n}` });
        await r.incidentes.guardar({
          ...datos.incidentes,
          codigoGlpi: `GLPI-huerfano-${n}`,
          codigoIssue: null,
          codigoExpediente: porTicket,
        });
        // Hito cerrado del 10 al 20 de enero de 2026 en el expediente del ticket.
        await r.hitos.guardar({
          ...datos.hitos,
          codigoExpediente: porTicket,
          fechaHoraIngreso: fecha('2026-01-10T00:00:00Z'),
          fechaHoraSalida: fecha('2026-01-20T00:00:00Z'),
        });
      });

      const desarrollador = () => ({ codigoDesarrollador: `DEV-${n}` });

      it('por desarrollador: la tarea asignada, el autor del commit y el responsable del ticket', async () => {
        await expect(filtrar(desarrollador())).resolves.toEqual([deTarea, porCommit, porTicket].sort());
      });

      it('une los criterios con «y»', async () => {
        await expect(filtrar({ ...desarrollador(), codigoModulo: 'MOD-CRE' })).resolves.toEqual([porTicket]);
        await expect(filtrar({ ...desarrollador(), etapa: '2_Desarrollo' })).resolves.toEqual([deTarea]);
        await expect(filtrar({ ...desarrollador(), etapa: '5_Estabilizacion' })).resolves.toEqual([]);
        await expect(
          filtrar({ ...desarrollador(), codigoModulo: 'MOD-CRE', etapa: '2_Desarrollo' }),
        ).resolves.toEqual([]);
      });

      it.each([
        ['termina el último día', { desde: fecha('2026-01-20T00:00:00Z') }, true],
        ['empieza el primero', { hasta: fecha('2026-01-10T00:00:00Z') }, true],
        ['lo contiene', { desde: fecha('2026-01-01T00:00:00Z'), hasta: fecha('2026-01-31T00:00:00Z') }, true],
        [
          'empieza después de salir',
          { desde: fecha('2026-01-20T00:00:00.001Z'), hasta: fecha('2026-01-31T00:00:00Z') },
          false,
        ],
        [
          'acaba antes de entrar',
          { desde: fecha('2026-01-01T00:00:00Z'), hasta: fecha('2026-01-09T23:59:59.999Z') },
          false,
        ],
      ])('el periodo que %s', async (_caso, periodo, incluido) => {
        const resultado = await filtrar({ ...desarrollador(), codigoModulo: 'MOD-CRE', periodo });
        expect(resultado).toEqual(incluido ? [porTicket] : []);
      });

      it('un hito abierto abarca todo periodo posterior a su ingreso', async () => {
        await expect(
          filtrar({ ...desarrollador(), periodo: { desde: fecha('2030-01-01T00:00:00Z') } }),
        ).resolves.toEqual([deTarea]);
      });

      it('pagina el resultado', async () => {
        const pagina = await r.expedientes.filtrar(desarrollador(), { limite: 2 });
        expect(pagina).toHaveLength(2);
      });

      it('7. listar y filtrar omiten los reemplazados, salvo que el criterio los pida', async () => {
        const [huerfano] = await r.expedientes.listar({ igual: { codigoExpediente: porCommit } });
        await r.expedientes.guardar({ ...huerfano, codigoExpedienteReemplazo: deTarea });
        await expect(filtrar(desarrollador())).resolves.toEqual([deTarea, porTicket].sort());
        await expect(r.expedientes.listar({ igual: { codigoExpediente: porCommit } })).resolves.toEqual([]);
        await expect(
          r.expedientes.listar({ igual: { codigoExpedienteReemplazo: deTarea } }),
        ).resolves.toMatchObject([{ codigoExpediente: porCommit }]);
        await expect(r.expedientes.buscar(porCommit)).resolves.toMatchObject({
          codigoExpedienteReemplazo: deTarea,
        });
      });
    });
  });
}
