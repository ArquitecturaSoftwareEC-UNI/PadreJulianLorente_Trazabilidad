// Lotes de las 4 fuentes. Cada forma es un esquema, de donde sale su tipo; adaptadores y simuladores los validan.
import { z } from 'zod';
import type { Fuente } from './puerto';

/** El lote no cumple el contrato. Solo nombra la fuente y los campos: nunca los valores recibidos (RNF-017). */
export class ErrorLoteInvalido extends Error {
  constructor(
    readonly fuente: Fuente,
    readonly campos: readonly string[],
  ) {
    super(`El lote de ${fuente} no cumple el contrato (${campos.join(', ') || 'forma general'})`);
    this.name = 'ErrorLoteInvalido';
  }
}

/** Valida y completa un lote; descarta lo que el contrato no declara. */
export function interpretarLote<T extends z.ZodType>(
  fuente: Fuente,
  esquema: T,
  recibido: unknown,
): z.output<T> {
  const resultado = esquema.safeParse(recibido);
  if (resultado.success) return resultado.data;
  const campos = resultado.error.issues.map((problema) => problema.path.join('.')).filter(Boolean);
  throw new ErrorLoteInvalido(fuente, [...new Set(campos)]);
}

const sinDato = (valor: unknown) => (valor === '' || valor === undefined ? null : valor);
/** «?» en el contrato: el origen puede no traerlo y entonces se entrega «null». */
const opcional = <T extends z.ZodType>(valor: T) => z.preprocess(sinDato, valor.nullable());

const codigo = z.string().min(1);
const textoLibre = z.string();
const fecha = z
  .union([z.date(), z.iso.datetime({ offset: true }), z.iso.date()])
  .transform((valor) => new Date(valor));
const horas = z.number().min(0);
/** Las horas de historia y ticket deben ser positivas en el almacenamiento: un 0 del origen es «sin dato». */
const horasPositivas = z.preprocess((valor) => (valor === 0 ? null : sinDato(valor)), horas.nullable());
const prioridad = z.number().int().min(1);
const conteo = z.number().int().min(0);

function esEnlaceSeguro(valor: unknown): boolean {
  const direccion = typeof valor === 'string' ? URL.parse(valor) : null;
  if (!direccion) return false;
  const web = direccion.protocol === 'https:' || direccion.protocol === 'http:';
  return web && direccion.username === '' && direccion.password === '';
}
/** Dirección para abrir el elemento en su herramienta. Si no es segura se omite, sin invalidar el lote. */
const enlaceOrigen = z.preprocess((valor) => (esEnlaceSeguro(valor) ? valor : null), z.string().nullable());

export const LOTE_REDMINE = z.object({
  proyectos: z.array(
    z.object({
      codigoPoa: codigo,
      nombre: codigo,
      modulo: codigo,
      prioridad,
      fechaInicio: opcional(fecha),
      fechaFin: opcional(fecha),
      enlaceOrigen,
    }),
  ),
  historias: z.array(
    z.object({
      codigoSpec: codigo,
      tipo: z.enum(['REQ', 'INI.TI']),
      codigoPoa: codigo,
      horasEstimadas: horasPositivas,
      fechaCompromiso: opcional(fecha),
      enlaceOrigen,
    }),
  ),
  tareas: z.array(
    z.object({
      codigoIssue: codigo,
      codigoSpec: opcional(codigo),
      asunto: textoLibre,
      esIncidente: z.boolean(),
      usuarioAsignado: opcional(codigo),
      nivelComplejidad: opcional(z.literal([1, 2, 3])),
      /** Texto de origen; con «cambiosEstado» permite normalizar etapas, armar hitos y detectar retornos. */
      estado: codigo,
      porcentajeReportado: z.number().min(0).max(100),
      prioridad: opcional(prioridad),
      /** Solo cuenta si no hay proyecto del que heredar. */
      modulo: opcional(codigo),
      horasEstimadas: opcional(horas),
      fechaInicio: opcional(fecha),
      fechaFin: opcional(fecha),
      predecesoras: z.array(codigo),
      /** Tal como se escribió, con sus errores (RF-013). */
      referenciaGlpi: opcional(codigo),
      cambiosEstado: z.array(z.object({ de: codigo, a: codigo, fecha, motivo: opcional(textoLibre) })),
      enlaceOrigen,
    }),
  ),
  usuarios: z.array(z.object({ usuario: codigo, nombre: codigo })),
});

export const LOTE_GLPI = z.object({
  incidentes: z.array(
    z.object({
      codigoGlpi: codigo,
      asunto: textoLibre,
      critico: z.boolean(),
      prioridad: opcional(prioridad),
      activo: z.boolean(),
      usuarioTecnico: opcional(codigo),
      modulo: opcional(codigo),
      horasEstimadasManual: horasPositivas,
      abiertoEn: fecha,
      enlaceOrigen,
    }),
  ),
});

export const LOTE_GITLAB = z.object({
  ramas: z.array(z.object({ repositorio: codigo, nombre: codigo, activa: z.boolean() })),
  commits: z.array(
    z.object({
      hash: codigo,
      repositorio: codigo,
      rama: codigo,
      /** De él salen el tipo y el «#ID». */
      mensaje: textoLibre,
      usuarioAutor: opcional(codigo),
      fecha,
      enlaceOrigen,
    }),
  ),
  solicitudesFusion: z.array(
    z.object({
      codigo,
      repositorio: codigo,
      rama: codigo,
      titulo: textoLibre,
      estado: z.enum(['abierta', 'fusionada', 'cerrada']),
      aprobada: z.boolean(),
      revisores: z.array(codigo),
      validaciones: opcional(z.enum(['exitosa', 'fallida', 'pendiente'])),
    }),
  ),
});

export const LOTE_SONARQUBE = z.object({
  analisis: z.array(
    z.object({
      codigoAnalisis: codigo,
      repositorio: codigo,
      rama: codigo,
      codigoSolicitudFusion: opcional(codigo),
      hashCommit: opcional(codigo),
      bugsCriticos: conteo,
      vulnerabilidades: conteo,
      fechaInspeccion: fecha,
      enlaceOrigen,
    }),
  ),
});

export type LoteRedmine = z.output<typeof LOTE_REDMINE>;
export type LoteGLPI = z.output<typeof LOTE_GLPI>;
export type LoteGitLab = z.output<typeof LOTE_GITLAB>;
export type LoteSonarQube = z.output<typeof LOTE_SONARQUBE>;
