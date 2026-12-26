// Estado temporal de sesiones e ingresos en curso (specs/004-acceso-privacidad/data-model.md). Nada de esto va al
// almacenamiento consolidado. Las llaves son la huella de lo que tiene el navegador, nunca su valor.
import { createHash } from 'node:crypto';

export interface DatosSesion {
  usuarioInstitucional: string;
  nombre: string;
  rolAutorizado: string;
  /** Milisegundos desde 1970. */
  ingresoEn: number;
  actividadEn: number;
}

export interface IngresoEnCurso {
  state: string;
  nonce: string;
  /** Verificador de PKCE. */
  verificador: string;
}

export interface LimitesSesion {
  inactividadMinutos: number;
  maximaHoras: number;
}

export const VIDA_INGRESO_MS = 5 * 60_000;

export const huella = (valor: string): string => createHash('sha256').update(valor).digest('hex');

/** Cuándo deja de valer: lo que ocurra antes, la inactividad o el máximo desde el ingreso. */
export function venceEn(
  { ingresoEn, actividadEn }: Pick<DatosSesion, 'ingresoEn' | 'actividadEn'>,
  { inactividadMinutos, maximaHoras }: LimitesSesion,
): number {
  return Math.min(actividadEn + inactividadMinutos * 60_000, ingresoEn + maximaHoras * 3_600_000);
}

/** Todas las operaciones rechazan si no se puede comprobar el estado: quien las usa no entrega datos. */
export interface IAlmacenSesiones {
  readonly limites: LimitesSesion;
  crear(referencia: string, datos: DatosSesion): Promise<void>;
  /** «null» si no existe o venció. No renueva. */
  leer(referencia: string): Promise<DatosSesion | null>;
  /** Anota actividad de la persona. «null» si no existe o venció: nunca revive una sesión. */
  renovar(referencia: string): Promise<DatosSesion | null>;
  borrar(referencia: string): Promise<void>;
  guardarIngreso(referencia: string, ingreso: IngresoEnCurso): Promise<void>;
  /** Lo entrega una sola vez y lo borra. */
  consumirIngreso(referencia: string): Promise<IngresoEnCurso | null>;
}
export const IAlmacenSesiones = Symbol('IAlmacenSesiones');
