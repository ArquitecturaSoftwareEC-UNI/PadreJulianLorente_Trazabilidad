// Texto de cada código que manda el servidor (Principio V). Si aparece un código sin texto, los tipos fallan.
import type * as C from '../contratos';

export const textosDominio = {
  errores: {
    'sesion-requerida': 'Su sesión terminó. Vuelva a ingresar.',
    'acceso-no-autorizado': 'Su cuenta no tiene acceso a esta información.',
    'servicio-no-disponible':
      'La información no está disponible en este momento. Intente de nuevo en unos minutos.',
    'rango-fechas-invalido': 'La fecha inicial debe ser anterior o igual a la fecha final.',
    'expediente-no-disponible': 'Este expediente ya no está disponible.',
    'rastro-no-verificable': 'No se pudo verificar el historial de este expediente, así que no se muestra.',
    'solicitud-invalida': 'No se pudo registrar la solicitud. Revise los datos e intente de nuevo.',
    'alerta-no-encontrada': 'La alerta ya no existe.',
    'periodo-invalido': 'El trimestre elegido no es válido.',
  },
  etapas: {
    '1_Analisis': 'Análisis',
    '2_Desarrollo': 'Desarrollo',
    '3_Certificacion': 'Certificación',
    '4_Despliegue': 'Despliegue',
    '5_Estabilizacion': 'Estabilización',
  },
  modulos: {
    FitSwitch: 'FitSwitch',
    SWI: 'SWI',
    CanalesElectronicos: 'Canales Electrónicos',
    Credito: 'Crédito',
    Antifraude: 'Antifraude',
    Nomina: 'Nómina',
  },
  semaforos: {
    Verde_Disponible: 'Disponible',
    Amarillo_CargaOptima: 'Carga óptima',
    Rojo_Sobreasignado: 'Sobreasignado',
  },
  complejidades: {
    Baja_2pts: 'Baja (2 puntos)',
    Media_5pts: 'Media (5 puntos)',
    Alta_13pts: 'Alta (13 puntos)',
  },
  tiposEspecificacion: {
    REQ_Requerimiento: 'Requerimiento',
    INI_TI_Iniciativa: 'Iniciativa de TI',
  },
  estadosSincronizacion: {
    ConsolidadoCompleto: 'Datos al día',
    SincronizacionParcialSnapshot: 'Datos parciales: alguna fuente no respondió',
    TrabajoSinTrazabilidad: 'Trabajo sin vínculo con la planificación',
    AbortadoPorRiesgoLOPDP: 'Detenido para proteger datos personales',
  },
  estadosAlerta: {
    Emitida: 'Pendiente',
    EnSeguimiento: 'En seguimiento',
    Atendida: 'Atendida',
    Suprimida24h: 'Ya avisada en las últimas 24 horas',
  },
  motivosAlerta: {
    SobrecargaMayor40h: 'Más de 40 horas en la semana',
    CertificacionMayor5Dias: 'Más de 5 días hábiles en Certificación',
    RetornoPorFallo: 'Retorno por una prueba fallida',
    IncidentePrioridad1: 'Incidente de prioridad 1',
    CambioPrioridadProyecto: 'Cambio de prioridad de un proyecto',
  },
  canales: {
    CanalMensajeriaCorporativo: 'Mensajería corporativa',
    ServicioCorreoCorporativo: 'Correo corporativo',
  },
  tiposCommit: {
    feat: 'Funcionalidad',
    fix: 'Corrección',
    test: 'Pruebas',
    refactor: 'Mejora interna',
  },
  resultadosEntrega: {
    Enviada: 'Enviada',
    ConmutadaACorreo: 'Enviada por correo al fallar la mensajería',
    Suprimida24h: 'No se repitió en 24 horas',
    EntregaFallida: 'No se pudo entregar',
  },
  criticidades: { Critica: 'Crítica', Alta: 'Alta', Media: 'Media' },
  fuentes: { Redmine: 'Redmine', GLPI: 'GLPI', GitLab: 'GitLab', SonarQube: 'SonarQube' },
  situaciones: {
    'detenida-certificacion': 'Detenida en Certificación',
    'retenida-despliegue': 'Retenida en Despliegue',
    'brecha-evidencia': 'Brecha de respaldo',
    'autor-distinto': 'Autor distinto',
    'hallazgo-calidad': 'Hallazgo de calidad',
    'en-plazo': 'En plazo',
  },
  atenciones: {
    'certificacion-detenida': 'Certificación detenida',
    sobrecarga: 'Sobrecarga semanal',
    'brecha-evidencia': 'Avance sin respaldo en código',
    'despliegue-retenido': 'Despliegue retenido',
  },
  estadosModulo: {
    estable: 'Estable',
    atencion: 'Atención',
    bloqueo: 'Bloqueo activo',
    'sin-actividad': 'Sin actividad',
  },
} satisfies {
  errores: Record<C.CodigoError, string>;
  etapas: Record<C.Etapa, string>;
  modulos: Record<C.Modulo, string>;
  semaforos: Record<C.Semaforo, string>;
  complejidades: Record<C.Complejidad, string>;
  tiposEspecificacion: Record<C.TipoEspecificacion, string>;
  estadosSincronizacion: Record<C.EstadoSincronizacion, string>;
  estadosAlerta: Record<C.EstadoAlerta, string>;
  motivosAlerta: Record<C.MotivoAlerta, string>;
  canales: Record<C.Canal, string>;
  tiposCommit: Record<C.TipoCommit, string>;
  resultadosEntrega: Record<C.ResultadoEntrega, string>;
  criticidades: Record<C.Criticidad, string>;
  fuentes: Record<C.Fuente, string>;
  situaciones: Record<C.Situacion, string>;
  atenciones: Record<C.TipoAtencion, string>;
  estadosModulo: Record<C.EstadoModulo, string>;
};
