import { AlertaOperativa } from '../../../src/dominios/alertas-gobierno-pmo/alerta-operativa';
import { DespachoNotificacion } from '../../../src/dominios/alertas-gobierno-pmo/despacho-notificacion';
import { EstadoAlerta, MotivoAlerta } from '../../../src/dominios/alertas-gobierno-pmo/enumeraciones';
import { ReporteTrimestral } from '../../../src/dominios/alertas-gobierno-pmo/reporte-trimestral';
import { UsuarioGestion } from '../../../src/dominios/alertas-gobierno-pmo/usuario-gestion';
import { ActividadCodigo } from '../../../src/dominios/ejecucion-tecnica/actividad-codigo';
import { Desarrollador } from '../../../src/dominios/ejecucion-tecnica/desarrollador';
import { NivelSemaforo } from '../../../src/dominios/ejecucion-tecnica/enumeraciones';
import { IncidenteSoporte } from '../../../src/dominios/ejecucion-tecnica/incidente-soporte';
import { ReporteCalidad } from '../../../src/dominios/ejecucion-tecnica/reporte-calidad';
import type { ExpedienteConsolidable } from '../../../src/dominios/planificacion-poa/asociaciones';
import {
  EtapaOficial,
  ModuloCoreFinanciero,
  NivelComplejidad,
  TipoEspecificacion,
} from '../../../src/dominios/planificacion-poa/enumeraciones';
import { HistoriaSpec } from '../../../src/dominios/planificacion-poa/historia-spec';
import { ModuloFinanciero } from '../../../src/dominios/planificacion-poa/modulo-financiero';
import { ProyectoPOA } from '../../../src/dominios/planificacion-poa/proyecto-poa';
import { TareaIssue } from '../../../src/dominios/planificacion-poa/tarea-issue';
import { EstadoSincronizacion } from '../../../src/dominios/trazabilidad-metricas/enumeraciones';
import { ExpedienteTrazabilidad } from '../../../src/dominios/trazabilidad-metricas/expediente-trazabilidad';
import { HitoEtapa } from '../../../src/dominios/trazabilidad-metricas/hito-etapa';
import { IndicadorDesempeno } from '../../../src/dominios/trazabilidad-metricas/indicador-desempeno';
import { RetornoFallo } from '../../../src/dominios/trazabilidad-metricas/retorno-fallo';
import type { Archivo } from '../../../src/utilitarios/reportes/archivo';

// Las comprobaciones de este archivo son de tipos: las informa «npm run tipos», no Jest.
type Igual<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Firma<A, B> = Igual<A, B> extends true ? true : ['firma distinta', A];

// Una entrada por operación de contracts/operaciones-dominio.md.
const planificacion: [
  Firma<ModuloFinanciero['consolidarPorModulo'], () => ExpedienteConsolidable>,
  Firma<ModuloFinanciero['evaluarCuelloBotellaEmbudo'], () => boolean>,
  Firma<ProyectoPOA['calcularDesviacionAvance'], () => number>,
  Firma<ProyectoPOA['registrarCambioPrioridad'], (nueva: number) => boolean>,
  Firma<HistoriaSpec['desglosarTareasPlanificadas'], () => TareaIssue[]>,
  Firma<HistoriaSpec['calcularAvancePonderado'], () => number>,
  Firma<TareaIssue['validarRespaldoEnCodigo'], () => number>,
  Firma<TareaIssue['cambiarEtapaOficial'], () => EtapaOficial>,
  Firma<TareaIssue['enlazarIncidenteGLPI'], () => boolean>,
] = [true, true, true, true, true, true, true, true, true];

const ejecucion: [
  Firma<Desarrollador['calcularCargaLaboral40h'], () => number>,
  Firma<Desarrollador['determinarSemaforoCapacidad'], () => NivelSemaforo>,
  Firma<Desarrollador['auditarDivergenciaAutoria'], () => boolean>,
  Firma<ActividadCodigo['verificarCommitsTipados25PorCiento'], () => boolean>,
  Firma<ActividadCodigo['validarCierreCienPorCiento'], () => boolean>,
  Firma<ActividadCodigo['clasificarCodigoSinTrazabilidad'], () => boolean>,
  Firma<IncidenteSoporte['normalizarReferenciaGLPI'], () => string>,
  Firma<IncidenteSoporte['asignarEsfuerzoAutomatico'], () => number>,
  Firma<IncidenteSoporte['clasificarSoporteSinTrazabilidad'], () => boolean>,
  Firma<ReporteCalidad['calcularPenalizacionCalidad'], () => number>,
  Firma<ReporteCalidad['verificarCompuertaCalidad'], () => boolean>,
] = [true, true, true, true, true, true, true, true, true, true, true];

const metricas: [
  Firma<ExpedienteTrazabilidad['unificarHistorial4Niveles'], () => ExpedienteTrazabilidad>,
  Firma<ExpedienteTrazabilidad['verificarCompuertaLOPDP'], () => boolean>,
  Firma<ExpedienteTrazabilidad['reconstruirCausaRaiz'], () => ExpedienteTrazabilidad>,
  Firma<HitoEtapa['calcularDiasHabiles'], () => number>,
  Firma<HitoEtapa['detectarAtrasoCertificacion'], () => boolean>,
  Firma<RetornoFallo['registrarRetornoADesarrollo'], () => number>,
  Firma<RetornoFallo['aplicarDescuentoDiezPuntos'], () => number>,
  Firma<IndicadorDesempeno['calcularEficiencia7030'], () => number>,
  Firma<IndicadorDesempeno['sellarRastroInmutable'], () => Promise<boolean>>,
] = [true, true, true, true, true, true, true, true, true];

const gobierno: [
  Firma<AlertaOperativa['evaluarUmbralEn200ms'], () => boolean>,
  Firma<AlertaOperativa['verificarSupresion24Horas'], () => boolean>,
  Firma<AlertaOperativa['marcarEstadoGestion'], () => EstadoAlerta>,
  Firma<DespachoNotificacion['despacharCanalMensajeria'], () => Promise<boolean>>,
  Firma<DespachoNotificacion['escalarACorreoPorFallo'], () => Promise<boolean>>,
  Firma<DespachoNotificacion['registrarBitacora100PorCiento'], () => Promise<void>>,
  Firma<UsuarioGestion['autenticarSesionTLS13'], () => Promise<boolean>>,
  Firma<UsuarioGestion['consultarYFiltrarTablero'], () => Promise<ExpedienteTrazabilidad[]>>,
  Firma<UsuarioGestion['gestionarAlertaOperativa'], () => Promise<boolean>>,
  Firma<ReporteTrimestral['consolidarMetricasTrimestre'], () => Promise<ReporteTrimestral>>,
  Firma<ReporteTrimestral['exportarInformeEjecutivo'], () => Promise<Archivo>>,
] = [true, true, true, true, true, true, true, true, true, true, true];

// D-09: datos que el origen puede no traer; quien los use debe contemplar la ausencia.
const opcionales: [
  Firma<TareaIssue['complejidad'], NivelComplejidad | undefined>,
  Firma<TareaIssue['horasEstimadas'], number | undefined>,
  Firma<HistoriaSpec['horasEstimadasBase'], number | undefined>,
  Firma<HistoriaSpec['fechaCompromiso'], Date | undefined>,
] = [true, true, true, true];

/** Nunca se ejecuta: cada línea marcada debe ser un error de tipos. */
export function losDerivadosNoSeReciben(): void {
  const fecha = new Date();
  const modulo = { codigoModulo: 'M', nombreCore: ModuloCoreFinanciero.SWI };
  const tarea = {
    codigoIssue: '#1',
    complejidad: NivelComplejidad.Baja_2pts,
    etapaActual: EtapaOficial['1_Analisis'],
    porcentajeReportado: 0,
  };
  const persona = { codigoDesarrollador: 'D', nombreCompleto: 'N' };
  const incidente = { codigoGLPI: 'G', esCriticoCoreFinanciero: false };
  const hito = { etapaOficial: EtapaOficial['1_Analisis'], fechaHoraIngreso: fecha };

  // @ts-expect-error derivado
  new ModuloFinanciero({ ...modulo, totalTareasActivas: 1 });
  // @ts-expect-error derivado
  new ModuloFinanciero({ ...modulo, tieneCuelloBotella: true });
  new ProyectoPOA({
    codigoPOA: 'P',
    nombreProyecto: 'N',
    prioridadEstrategica: 1,
    // @ts-expect-error derivado
    avancePlanificadoVsReal: 1,
  });
  new HistoriaSpec({
    codigoSpec: 'S',
    tipoRequerimiento: TipoEspecificacion.REQ_Requerimiento,
    horasEstimadasBase: 1,
    fechaCompromiso: fecha,
    // @ts-expect-error derivado
    porcentajeCumplimiento: 1,
  });
  // @ts-expect-error derivado
  new TareaIssue({ ...tarea, avanceRealVerificado: 1 });
  // @ts-expect-error derivado
  new Desarrollador({ ...persona, horasEfectivasSemana: 1 });
  // @ts-expect-error derivado
  new Desarrollador({ ...persona, semaforo: NivelSemaforo.Verde_Disponible });
  // @ts-expect-error constante
  new Desarrollador({ ...persona, capacidadBaseSemanal: 30 });
  // @ts-expect-error derivado
  new IncidenteSoporte({ ...incidente, horasCargaEstandar: 4 });
  // @ts-expect-error derivado
  new IncidenteSoporte({ ...incidente, puntosFibonacci: 3 });
  // @ts-expect-error derivado
  new IncidenteSoporte({ ...incidente, tieneTareaEspejoRedmine: true });
  new ReporteCalidad({
    codigoAnalisis: 'A',
    bugsCriticosAbiertos: 0,
    vulnerabilidadesAbiertas: 0,
    fechaInspeccion: fecha,
    // @ts-expect-error derivado
    puntosPenalizacion: 0,
  });
  new ExpedienteTrazabilidad({
    codigoExpediente: 'E',
    llaveNaturalCompuesta: 'L',
    estadoSincronizacion: EstadoSincronizacion.ConsolidadoCompleto,
    modulo: new ModuloFinanciero(modulo),
    anonimizadoLOPDP: true,
    // @ts-expect-error derivado
    tieneBrechaEvidencia: true,
  });
  // @ts-expect-error derivado
  new HitoEtapa({ ...hito, diasHabilesPermanencia: 1 });
  // @ts-expect-error derivado
  new HitoEtapa({ ...hito, esCuelloDeBotella: true });
  // @ts-expect-error derivado
  new IndicadorDesempeno({ codigoIndicador: 'I', puntajeEficiencia: 97 });
  new AlertaOperativa({
    codigoAlerta: 'A',
    motivo: MotivoAlerta.RetornoPorFallo,
    mensajeEjecutivoClaro: 'M',
    estado: EstadoAlerta.Emitida,
    // @ts-expect-error derivado
    suprimidaAntiSpam24h: true,
  });
  new ReporteTrimestral({
    codigoInforme: 'R',
    periodoTrimestre: '2026-T4',
    totalProyectosPOA_REQ_INITI: 0,
    totalIncidentesGLPI: 0,
    // @ts-expect-error derivado
    certificacionesATiempoVsAtrasadas: '0/0',
  });
}

/** Nunca se ejecuta: el valor inicial «verdadero» del diccionario no se asume sin verificación. */
export function laAnonimizacionSeDeclara(): void {
  const modulo = new ModuloFinanciero({ codigoModulo: 'M', nombreCore: ModuloCoreFinanciero.SWI });

  // @ts-expect-error obligatorio
  new ExpedienteTrazabilidad({
    codigoExpediente: 'E',
    llaveNaturalCompuesta: 'L',
    estadoSincronizacion: EstadoSincronizacion.ConsolidadoCompleto,
    modulo,
  });
}

describe('firmas del dominio', () => {
  it('cubre las 40 operaciones', () => {
    expect([...planificacion, ...ejecucion, ...metricas, ...gobierno]).toHaveLength(40);
  });

  it('declara opcionales los datos que el origen puede no traer (D-09)', () => {
    expect(opcionales).toHaveLength(4);
  });
});
