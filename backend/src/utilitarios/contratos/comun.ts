// Piezas comunes de la API de la web (specs/003-contratos-puertos/contracts/api-web.md). Una sola definición: de aquí
// salen la validación, «openapi.json» y los tipos que la web importa con «import type».
import { z } from 'zod';

// Códigos de catálogo: los del diccionario. Una prueba los compara con las enumeraciones del dominio.
export const ETAPAS = [
  '1_Analisis',
  '2_Desarrollo',
  '3_Certificacion',
  '4_Despliegue',
  '5_Estabilizacion',
] as const;
export const MODULOS = [
  'FitSwitch',
  'SWI',
  'CanalesElectronicos',
  'Credito',
  'Antifraude',
  'Nomina',
] as const;
export const SEMAFOROS = ['Verde_Disponible', 'Amarillo_CargaOptima', 'Rojo_Sobreasignado'] as const;
export const COMPLEJIDADES = ['Baja_2pts', 'Media_5pts', 'Alta_13pts'] as const;
export const TIPOS_ESPECIFICACION = ['REQ_Requerimiento', 'INI_TI_Iniciativa'] as const;
export const ESTADOS_SINCRONIZACION = [
  'ConsolidadoCompleto',
  'SincronizacionParcialSnapshot',
  'TrabajoSinTrazabilidad',
  'AbortadoPorRiesgoLOPDP',
] as const;
export const ESTADOS_ALERTA = ['Emitida', 'EnSeguimiento', 'Atendida', 'Suprimida24h'] as const;
export const MOTIVOS_ALERTA = [
  'SobrecargaMayor40h',
  'CertificacionMayor5Dias',
  'RetornoPorFallo',
  'IncidentePrioridad1',
  'CambioPrioridadProyecto',
] as const;
export const CANALES = ['CanalMensajeriaCorporativo', 'ServicioCorreoCorporativo'] as const;
export const TIPOS_COMMIT = ['feat', 'fix', 'test', 'refactor'] as const;
export const RESULTADOS_ENTREGA = ['Enviada', 'ConmutadaACorreo', 'Suprimida24h', 'EntregaFallida'] as const;
export const CRITICIDADES = ['Critica', 'Alta', 'Media'] as const;
export const FUENTES = ['Redmine', 'GLPI', 'GitLab', 'SonarQube'] as const;
/** Estado de una tarea frente a sus plazos y su evidencia. */
export const SITUACIONES = [
  'detenida-certificacion',
  'retenida-despliegue',
  'brecha-evidencia',
  'autor-distinto',
  'hallazgo-calidad',
  'en-plazo',
] as const;
export const ATENCIONES = [
  'certificacion-detenida',
  'sobrecarga',
  'brecha-evidencia',
  'despliegue-retenido',
] as const;
export const ESTADOS_MODULO = ['estable', 'atencion', 'bloqueo', 'sin-actividad'] as const;

/** Errores que puede devolver cualquier operación, con su estado HTTP. */
export const ERRORES_COMUNES = {
  'sesion-requerida': 401,
  'acceso-no-autorizado': 403,
  'servicio-no-disponible': 503,
} as const;
export const CODIGOS_ERROR = [
  'sesion-requerida',
  'acceso-no-autorizado',
  'servicio-no-disponible',
  'rango-fechas-invalido',
  'expediente-no-disponible',
  'rastro-no-verificable',
  'solicitud-invalida',
  'alerta-no-encontrada',
  'periodo-invalido',
] as const;

/** Sin texto, traza ni datos consultados: la web traduce el código (RNF-002). */
export const RespuestaError = z.strictObject({ codigo: z.enum(CODIGOS_ERROR) });

export const fechaHora = z.iso.datetime({ offset: true });
export const fecha = z.iso.date();
export const porcentaje = z.number().min(0).max(100);
export const horas = z.number().min(0);
export const entero = z.int().min(0);
export const texto = z.string().min(1);
export const persona = z.strictObject({ codigo: texto, nombre: texto });

export type RespuestaError = z.infer<typeof RespuestaError>;
export type CodigoError = (typeof CODIGOS_ERROR)[number];
export type Etapa = (typeof ETAPAS)[number];
export type Modulo = (typeof MODULOS)[number];
export type Semaforo = (typeof SEMAFOROS)[number];
export type Complejidad = (typeof COMPLEJIDADES)[number];
export type TipoEspecificacion = (typeof TIPOS_ESPECIFICACION)[number];
export type EstadoSincronizacion = (typeof ESTADOS_SINCRONIZACION)[number];
export type EstadoAlerta = (typeof ESTADOS_ALERTA)[number];
export type MotivoAlerta = (typeof MOTIVOS_ALERTA)[number];
export type Canal = (typeof CANALES)[number];
export type TipoCommit = (typeof TIPOS_COMMIT)[number];
export type ResultadoEntrega = (typeof RESULTADOS_ENTREGA)[number];
export type Criticidad = (typeof CRITICIDADES)[number];
export type Fuente = (typeof FUENTES)[number];
export type Situacion = (typeof SITUACIONES)[number];
export type TipoAtencion = (typeof ATENCIONES)[number];
export type EstadoModulo = (typeof ESTADOS_MODULO)[number];
export type Persona = z.infer<typeof persona>;
