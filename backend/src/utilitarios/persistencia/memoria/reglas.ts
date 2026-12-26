// Las reglas CHECK de la migración, para que la memoria rechace lo mismo que PostgreSQL.
import type { Fila, NombreTabla } from '../tablas';

type Regla = [columna: string, cumple: (fila: Fila) => boolean];

const ETAPAS = ['1_Analisis', '2_Desarrollo', '3_Certificacion', '4_Despliegue', '5_Estabilizacion'];

// Como en SQL, un valor vacío cumple la regla.
const si = (campo: string, cumple: (valor: never) => boolean): Regla => [
  campo,
  (fila) => fila[campo] === null || cumple(fila[campo] as never),
];
const enLista = (campo: string, lista: string[]) => si(campo, (v: string) => lista.includes(v));
const porcentaje = (campo: string) => si(campo, (v: number) => v >= 0 && v <= 100);
const noNegativo = (campo: string) => si(campo, (v: number) => v >= 0);
const positivo = (campo: string) => si(campo, (v: number) => v > 0);

export const REGLAS: Partial<Record<NombreTabla, Regla[]>> = {
  modulos: [
    enLista('nombreCore', ['FitSwitch', 'SWI', 'CanalesElectronicos', 'Credito', 'Antifraude', 'Nomina']),
  ],
  historias: [
    enLista('tipoRequerimiento', ['REQ_Requerimiento', 'INI_TI_Iniciativa']),
    positivo('horasEstimadasBase'),
    porcentaje('porcentajeCumplimiento'),
  ],
  tareas: [
    noNegativo('horasEstimadas'),
    enLista('complejidad', ['Baja_2pts', 'Media_5pts', 'Alta_13pts']),
    enLista('etapaActual', ETAPAS),
    porcentaje('porcentajeReportado'),
    porcentaje('avanceRealVerificado'),
  ],
  desarrolladores: [
    si('capacidadBaseSemanal', (v: number) => v === 40),
    enLista('semaforo', ['Verde_Disponible', 'Amarillo_CargaOptima', 'Rojo_Sobreasignado']),
  ],
  actividades: [
    enLista('tipoCommit', ['feat', 'fix', 'test', 'refactor']),
    ['codigoExpediente', (f) => f.codigoIssue === null || f.codigoExpediente === null],
  ],
  participantes: [enLista('rol', ['autor', 'revisor'])],
  incidentes: [
    positivo('horasEstimadasManual'),
    ['codigoExpediente', (f) => f.codigoIssue === null || f.codigoExpediente === null],
  ],
  reportesCalidad: [noNegativo('bugsCriticosAbiertos'), noNegativo('vulnerabilidadesAbiertas')],
  expedientes: [
    enLista('estadoSincronizacion', [
      'ConsolidadoCompleto',
      'SincronizacionParcialSnapshot',
      'TrabajoSinTrazabilidad',
      'AbortadoPorRiesgoLOPDP',
    ]),
    ['anonimizadoLopdp', (f) => f.anonimizadoLopdp === true],
    [
      'codigoExpedienteReemplazo',
      (f) =>
        f.codigoExpedienteReemplazo === null ||
        (f.codigoIssue === null && f.codigoExpedienteReemplazo !== f.codigoExpediente),
    ],
  ],
  hitos: [
    enLista('etapaOficial', ETAPAS),
    noNegativo('diasHabilesPermanencia'),
    [
      'fechaHoraSalida',
      (f) => f.fechaHoraSalida === null || (f.fechaHoraSalida as Date) >= (f.fechaHoraIngreso as Date),
    ],
  ],
  retornos: [enLista('etapaOrigenRechazo', ETAPAS), si('penalizacionCalidad', (v: number) => v <= 0)],
  indicadores: [
    porcentaje('puntajeEficiencia'),
    porcentaje('pesoAvanceReal'),
    porcentaje('pesoCalidadTecnica'),
    ['pesoCalidadTecnica', (f) => (f.pesoAvanceReal as number) + (f.pesoCalidadTecnica as number) === 100],
  ],
  alertas: [
    enLista('motivo', [
      'SobrecargaMayor40h',
      'CertificacionMayor5Dias',
      'RetornoPorFallo',
      'IncidentePrioridad1',
      'CambioPrioridadProyecto',
    ]),
    enLista('estado', ['Emitida', 'EnSeguimiento', 'Atendida', 'Suprimida24h']),
    ['gestionadaEn', (f) => (f.gestionadaPor === null) === (f.gestionadaEn === null)],
    enLista('criticidad', ['Critica', 'Alta', 'Media']),
  ],
  sincronizaciones: [
    enLista('fuente', ['Redmine', 'GLPI', 'GitLab', 'SonarQube']),
    enLista('resultadoUltimoIntento', [
      'Exito',
      'EsperaAgotada',
      'Indisponible',
      'CredencialRechazada',
      'RespuestaInvalida',
    ]),
  ],
  despachos: [
    enLista('canal', ['CanalMensajeriaCorporativo', 'ServicioCorreoCorporativo']),
    enLista('resultadoEntrega', ['Enviada', 'ConmutadaACorreo', 'Suprimida24h', 'EntregaFallida']),
  ],
  usuarios: [enLista('rolAutorizado', ['Jefe de Desarrollo', 'PMO'])],
  reportes: [
    porcentaje('porcentajeCumplimiento'),
    noNegativo('totalProyectosPoa'),
    noNegativo('totalRequerimientosReq'),
    noNegativo('totalIniciativasIniTi'),
    noNegativo('totalIncidentesGlpi'),
    noNegativo('certificacionesATiempo'),
    noNegativo('certificacionesAtrasadas'),
  ],
};
