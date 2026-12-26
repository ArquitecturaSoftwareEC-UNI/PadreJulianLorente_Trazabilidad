// Filtrado del tablero (CU-05): lo implementa «023».
import { z } from 'zod';
import { ETAPAS, fecha, MODULOS, persona, texto } from './comun';
import { TableroDisponible } from './tablero';

/** Lo que la web puede elegir. */
export const DimensionesFiltrado = z.strictObject({
  desarrolladores: z.array(persona),
  modulos: z.array(z.enum(MODULOS)),
  etapas: z.array(z.enum(ETAPAS)),
  /** Primer y último día con datos; sin datos, vacío. */
  periodo: z.strictObject({ desde: fecha, hasta: fecha }).nullable(),
});

/** Parámetros de «filtrarTablero»: uno por dimensión, combinados con «y». */
export const ConsultaFiltrado = z
  .strictObject({
    desarrollador: texto,
    modulo: z.enum(MODULOS),
    etapa: z.enum(ETAPAS),
    desde: fecha,
    hasta: fecha,
  })
  .partial();

export const TableroFiltrado = z.strictObject({
  ...TableroDisponible.shape,
  /** Los filtros aplicados, para las etiquetas que se retiran una a una (RF-028). */
  filtros: ConsultaFiltrado,
  sinCoincidencias: z.boolean(),
});

export type DimensionesFiltrado = z.infer<typeof DimensionesFiltrado>;
export type ConsultaFiltrado = z.infer<typeof ConsultaFiltrado>;
export type TableroFiltrado = z.infer<typeof TableroFiltrado>;
