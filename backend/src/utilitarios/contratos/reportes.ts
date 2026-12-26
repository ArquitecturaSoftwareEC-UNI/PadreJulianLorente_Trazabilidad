// Reporte trimestral (CU-08): lo implementa «033».
import { z } from 'zod';
import { entero, MODULOS, porcentaje, texto } from './comun';

export const periodo = z.string().regex(/^\d{4}-T[1-4]$/);

export const ListaPeriodos = z.strictObject({ periodos: z.array(periodo) });

const cifras = {
  totales: z.strictObject({
    proyectosPoa: entero,
    requerimientos: entero,
    iniciativas: entero,
    incidentes: entero,
  }),
  /** Vacío si el trimestre no tiene nada que medir. */
  cumplimiento: porcentaje.nullable(),
  certificaciones: z.strictObject({ aTiempo: entero, atrasadas: entero }),
};

export const ReporteTrimestral = z.strictObject({
  codigoInforme: texto,
  periodo,
  ...cifras,
  porModulo: z.array(z.strictObject({ modulo: z.enum(MODULOS), ...cifras })),
});

export const ConsultaReporte = z.strictObject({ periodo });
export const ConsultaExportacion = z.strictObject({ periodo, formato: z.enum(['pdf', 'xlsx']) });

/** Solo describe el archivo del servidor de ejemplo: la respuesta real son sus bytes. */
export const ArchivoDeEjemplo = z.strictObject({ nombre: texto, tipo: texto, contenido: z.string() });

export type ListaPeriodos = z.infer<typeof ListaPeriodos>;
export type ReporteTrimestral = z.infer<typeof ReporteTrimestral>;
export type ConsultaReporte = z.infer<typeof ConsultaReporte>;
export type ConsultaExportacion = z.infer<typeof ConsultaExportacion>;
