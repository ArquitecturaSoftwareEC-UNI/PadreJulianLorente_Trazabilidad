// Textos comunes de la base: marco, sesión, piezas y estados (Principio V). Los toma el catálogo como «base».
import type { CodigoError } from '../contratos';
import { textosDominio } from '../textos/dominio';

export const textosBase = {
  marca: 'Padre Julián Lorente',
  secciones: 'Secciones de la vista',
  resumen: 'Resumen',
  equipo: 'Equipo',
  modulos: 'Módulos y Proyectos',
  modulosCorto: 'Módulos',
  sesion: 'Sesión institucional',
  sesionSegura: 'Sesión segura',
  cifrado: 'TLS 1.3',
  datosSocios: 'Datos de socios',
  anonimizados: 'Anonimizados',
  cerrar: 'Cerrar',
  teclaCerrar: 'Esc',
  cargando: 'Cargando…',
  reintentar: 'Reintentar',
  sinDato: 'sin dato',
  enPreparacion: 'En preparación',
  enPreparacionDetalle: 'Esta parte estará disponible próximamente.',
  errores: (codigo: CodigoError): string => textosDominio.errores[codigo],
} as const;
