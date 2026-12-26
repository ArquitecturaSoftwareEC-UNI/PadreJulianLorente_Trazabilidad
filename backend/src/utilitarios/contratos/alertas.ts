// Alertas (CU-07): las implementa «032».
import { z } from 'zod';
import {
  CANALES,
  CRITICIDADES,
  entero,
  ESTADOS_ALERTA,
  fechaHora,
  MODULOS,
  MOTIVOS_ALERTA,
  RESULTADOS_ENTREGA,
  texto,
} from './comun';

export const Alerta = z.strictObject({
  codigo: texto,
  motivo: z.enum(MOTIVOS_ALERTA),
  criticidad: z.enum(CRITICIDADES).nullable(),
  modulo: z.enum(MODULOS).nullable(),
  /** La única frase que viaja hecha, sin códigos técnicos (RF-006). */
  mensaje: texto,
  emitidaEn: fechaHora,
  estado: z.enum(ESTADOS_ALERTA),
  entregas: z.array(
    z.strictObject({ canal: z.enum(CANALES), resultado: z.enum(RESULTADOS_ENTREGA), fecha: fechaHora }),
  ),
  gestionadaPor: texto.nullable(),
  gestionadaEn: fechaHora.nullable(),
  codigoExpediente: texto.nullable(),
});

export const ListaAlertas = z.strictObject({
  alertas: z.array(Alerta),
  pendientes: entero,
  suprimidas24h: entero,
});

export const ConsultaAlertas = z
  .strictObject({ vista: z.enum(['todas', 'pendientes', 'gestionadas']) })
  .partial();

/** Repetir la misma gestión no falla. */
export const GestionAlerta = z.strictObject({ estado: z.enum(['EnSeguimiento', 'Atendida']) });

export type Alerta = z.infer<typeof Alerta>;
export type ListaAlertas = z.infer<typeof ListaAlertas>;
export type ConsultaAlertas = z.infer<typeof ConsultaAlertas>;
export type GestionAlerta = z.infer<typeof GestionAlerta>;
