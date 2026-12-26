// Auditoría de un expediente (CU-06): la implementa «013». O la respuesta completa o un error: nunca parcial (flujo 4a).
import { z } from 'zod';
import {
  COMPLEJIDADES,
  CRITICIDADES,
  entero,
  ESTADOS_SINCRONIZACION,
  ETAPAS,
  fechaHora,
  FUENTES,
  horas,
  MODULOS,
  persona,
  porcentaje,
  SITUACIONES,
  texto,
  TIPOS_ESPECIFICACION,
} from './comun';

export const CadenaDeTrazabilidad = z.strictObject({
  proyecto: z.strictObject({ codigoPoa: texto, nombre: texto, prioridad: z.int().min(1) }).nullable(),
  especificacion: z
    .strictObject({
      codigoSpec: texto,
      tipo: z.enum(TIPOS_ESPECIFICACION),
      horasEstimadas: horas.nullable(),
      fechaCompromiso: fechaHora.nullable(),
    })
    .nullable(),
  tarea: z
    .strictObject({
      codigoIssue: texto,
      asunto: texto.nullable(),
      complejidad: z.enum(COMPLEJIDADES).nullable(),
      puntos: entero.nullable(),
      horasEstimadas: horas.nullable(),
      fechaInicio: fechaHora.nullable(),
      fechaFin: fechaHora.nullable(),
      predecesoras: z.array(texto),
      porcentajeReportado: porcentaje,
      avanceVerificado: porcentaje.nullable(),
    })
    .nullable(),
  incidentes: z.array(
    z.strictObject({
      codigoGlpi: texto,
      asunto: texto.nullable(),
      critico: z.boolean(),
      activo: z.boolean(),
      horas: horas.nullable(),
    }),
  ),
  codigo: z.strictObject({
    repositorios: z.array(texto),
    ramas: z.array(texto),
    solicitudes: z.array(
      z.strictObject({ codigo: texto, aprobada: z.boolean(), revisionPendiente: z.boolean() }),
    ),
    commits: z.strictObject({ feat: entero, fix: entero, test: entero, refactor: entero, sinTipo: entero }),
    revisoresQa: z.array(persona),
  }),
  calidad: z
    .strictObject({ bugsCriticos: entero, vulnerabilidades: entero, fechaInspeccion: fechaHora })
    .nullable(),
});

export const Auditoria = z.strictObject({
  expediente: z.strictObject({
    codigo: texto,
    modulo: z.enum(MODULOS),
    etapa: z.enum(ETAPAS).nullable(),
    diasHabiles: horas.nullable(),
    estadoSincronizacion: z.enum(ESTADOS_SINCRONIZACION),
  }),
  responsable: persona.nullable(),
  cadena: CadenaDeTrazabilidad,
  eslabonesFaltantes: z.array(
    z.enum(['proyecto', 'especificacion', 'tarea', 'incidente', 'codigo', 'calidad']),
  ),
  /** Avance reportado sin el respaldo que exige (RF-038, flujo 3a). */
  brecha: z
    .strictObject({
      porcentajeReportado: porcentaje,
      avanceVerificado: porcentaje.nullable(),
      falta: z.array(z.enum(['rama-y-commits', 'solicitud-aprobada', 'validaciones-exitosas'])),
    })
    .nullable(),
  divergencia: z.strictObject({ asignado: persona, autores: z.array(persona) }).nullable(),
  historial: z.array(
    z.strictObject({
      etapa: z.enum(ETAPAS),
      ingreso: fechaHora,
      salida: fechaHora.nullable(),
      diasHabiles: horas.nullable(),
      retorno: z.strictObject({ etapaOrigen: z.enum(ETAPAS), motivo: texto, fecha: fechaHora }).nullable(),
      cuelloDeBotella: z.boolean(),
    }),
  ),
  eficiencia: z
    .strictObject({
      puntaje: porcentaje,
      versionFormula: texto,
      huella: texto,
      entradas: z.record(z.string(), z.number()),
      componentes: z.strictObject({ avance: porcentaje, calidad: porcentaje }),
    })
    .nullable(),
  puntosBloqueo: z.array(z.strictObject({ tipo: z.enum(SITUACIONES), criticidad: z.enum(CRITICIDADES) })),
  enlaces: z.array(
    z.strictObject({
      herramienta: z.enum(FUENTES),
      referencia: texto,
      url: z.url({ protocol: /^https?$/ }),
    }),
  ),
});

export type CadenaDeTrazabilidad = z.infer<typeof CadenaDeTrazabilidad>;
export type Auditoria = z.infer<typeof Auditoria>;
