// Sesión de gestión (specs/004-acceso-privacidad/contracts/acceso.md).
import { z } from 'zod';
import { fechaHora, texto } from './comun';

/** Los dos roles que pueden ingresar (RF-030). Ambos ven la misma vista. */
export const ROLES_AUTORIZADOS = ['Jefe de Desarrollo', 'PMO'] as const;

export const Sesion = z.strictObject({ nombre: texto, rol: z.enum(ROLES_AUTORIZADOS), venceEn: fechaHora });

export const CierreSesion = z.strictObject({
  /** Adonde ir para cerrar también la sesión del proveedor; «null» si no lo ofrece. */
  urlCierreProveedor: z.url({ protocol: /^https?$/ }).nullable(),
});

export type RolAutorizado = (typeof ROLES_AUTORIZADOS)[number];
export type Sesion = z.infer<typeof Sesion>;
export type CierreSesion = z.infer<typeof CierreSesion>;
