// Tablero de control (CU-04): lo implementa «030».
import { z } from 'zod';
import {
  ATENCIONES,
  CRITICIDADES,
  entero,
  ESTADOS_MODULO,
  ETAPAS,
  fechaHora,
  FUENTES,
  horas,
  MODULOS,
  porcentaje,
  SEMAFOROS,
  SITUACIONES,
  texto,
  TIPOS_ESPECIFICACION,
} from './comun';

export const FuenteDelTablero = z.strictObject({
  fuente: z.enum(FUENTES),
  ultimaConsolidacion: fechaHora.nullable(),
  /** Los datos de esta fuente son los de un ciclo anterior (flujo 2a). */
  conRespaldo: z.boolean(),
});

export const Resumen = z.strictObject({
  capacidad: z.strictObject({ horas, horasBase: horas, porcentaje: z.number().min(0), sobre40h: entero }),
  avance: z.strictObject({ verificado: porcentaje, reportado: porcentaje, entregasAjustadas: entero }),
  eficienciaPromedio: porcentaje.nullable(),
  bloqueos: entero,
  sinVinculo: entero,
});

export const EtapaDelEmbudo = z.strictObject({
  etapa: z.enum(ETAPAS),
  total: entero,
  porcentaje,
  maxDiasHabiles: horas,
  plazoSuperado: z.boolean(),
  /** Más del 35 % de las tareas activas (RF-036). */
  concentracion: z.boolean(),
  expedienteDestacado: texto.nullable(),
});

export const Atencion = z.strictObject({
  codigo: texto,
  tipo: z.enum(ATENCIONES),
  criticidad: z.enum(CRITICIDADES).nullable(),
  codigoExpediente: texto.nullable(),
  codigoIssue: texto.nullable(),
  codigoDesarrollador: texto.nullable(),
  modulo: z.enum(MODULOS).nullable(),
  cifras: z.strictObject({
    diasHabiles: horas.nullable(),
    horas: horas.nullable(),
    porcentaje: z.number().min(0).nullable(),
  }),
});

export const DesarrolladorDelTablero = z.strictObject({
  codigo: texto,
  nombre: texto,
  horas: z.strictObject({ proyectos: horas, soporte: horas, qa: horas, total: horas }),
  porcentaje: z.number().min(0),
  semaforo: z.enum(SEMAFOROS),
  puntos: entero,
  tareas: entero,
  tareasSinEstimacion: entero,
  tareasSinComplejidad: entero,
  incidentes: entero,
  revisionesQa: entero,
  eficiencia: z.strictObject({ puntaje: porcentaje, avance: porcentaje, calidad: porcentaje }).nullable(),
  marcas: z.strictObject({ brecha: z.boolean(), sinVinculo: z.boolean(), divergencia: z.boolean() }),
});

export const ModuloDelTablero = z.strictObject({
  modulo: z.enum(MODULOS),
  horas,
  expedientes: entero,
  incidentes: entero,
  hallazgosCalidad: entero,
  estado: z.enum(ESTADOS_MODULO),
  expedienteDestacado: texto.nullable(),
});

export const TareaDelProyecto = z.strictObject({
  codigoExpediente: texto,
  codigoSpec: texto,
  tipo: z.enum(TIPOS_ESPECIFICACION),
  codigoIssue: texto,
  asunto: texto.nullable(),
  desarrollador: texto.nullable(),
  etapa: z.enum(ETAPAS),
  diasHabiles: horas,
  horas: horas.nullable(),
  situacion: z.enum(SITUACIONES),
});

export const ProyectoDelTablero = z.strictObject({
  codigoPoa: texto,
  nombre: texto,
  modulo: z.enum(MODULOS),
  prioridad: z.int().min(1),
  avanceVerificado: porcentaje,
  avancePlanificado: porcentaje.nullable(),
  avanceReportado: porcentaje,
  tareas: z.array(TareaDelProyecto),
});

export const SinVinculo = z.strictObject({
  codigoExpediente: texto,
  tipo: z.enum(['codigo', 'soporte']),
  codigoGlpi: texto.nullable(),
  rama: texto.nullable(),
  repositorio: texto.nullable(),
  asunto: texto.nullable(),
  desarrollador: texto.nullable(),
  modulo: z.enum(MODULOS),
  horas: horas.nullable(),
});

/** Secciones del tablero; las comparten el estado completo, el filtrado y las actualizaciones. */
export const SECCIONES = {
  generadoEn: fechaHora,
  fuentes: z.array(FuenteDelTablero),
  resumen: Resumen,
  embudo: z.array(EtapaDelEmbudo),
  atencion: z.array(Atencion),
  desarrolladores: z.array(DesarrolladorDelTablero),
  modulos: z.array(ModuloDelTablero),
  proyectos: z.array(ProyectoDelTablero),
  sinVinculo: z.array(SinVinculo),
  alertasPendientes: entero,
};

export const TableroDisponible = z.strictObject({
  estado: z.literal('disponible'),
  ...SECCIONES,
  embudo: SECCIONES.embudo.length(ETAPAS.length),
  modulos: SECCIONES.modulos.length(MODULOS.length),
});
/** Aún no hubo ninguna sincronización (flujo 2b): no es lo mismo que «cero resultados». */
export const TableroSinSincronizacion = z.strictObject({ estado: z.literal('sin-sincronizacion') });
export const Tablero = z.discriminatedUnion('estado', [TableroDisponible, TableroSinSincronizacion]);

const { generadoEn, ...porSeccion } = SECCIONES;
const codigos = z.array(texto);

/** Evento «actualizacion»: solo los elementos cambiados, reconocidos por su código (RF-034). */
export const ActualizacionTablero = z.strictObject({
  idCiclo: texto,
  generadoEn,
  cambios: z.strictObject(porSeccion).partial(),
  eliminados: z
    .strictObject({ atencion: codigos, desarrolladores: codigos, proyectos: codigos, sinVinculo: codigos })
    .partial(),
});

export type FuenteDelTablero = z.infer<typeof FuenteDelTablero>;
export type Resumen = z.infer<typeof Resumen>;
export type EtapaDelEmbudo = z.infer<typeof EtapaDelEmbudo>;
export type Atencion = z.infer<typeof Atencion>;
export type DesarrolladorDelTablero = z.infer<typeof DesarrolladorDelTablero>;
export type ModuloDelTablero = z.infer<typeof ModuloDelTablero>;
export type TareaDelProyecto = z.infer<typeof TareaDelProyecto>;
export type ProyectoDelTablero = z.infer<typeof ProyectoDelTablero>;
export type SinVinculo = z.infer<typeof SinVinculo>;
export type TableroDisponible = z.infer<typeof TableroDisponible>;
export type Tablero = z.infer<typeof Tablero>;
export type ActualizacionTablero = z.infer<typeof ActualizacionTablero>;
