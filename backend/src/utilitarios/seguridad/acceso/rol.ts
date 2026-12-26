// Quién ingresa, según la credencial del proveedor (specs/004-acceso-privacidad, research R-07).
import type { ConfiguracionAcceso } from '../../../plataformas/proveedores-externos/configuracion';
import type { RolAutorizado } from '../../contratos/sesion';

export type ReglasDeIdentidad = Pick<
  ConfiguracionAcceso,
  'atributoCuenta' | 'atributoRol' | 'valorJefe' | 'valorPmo'
>;

export type Identidad =
  | {
      resultado: 'autorizada';
      usuarioInstitucional: string;
      nombre: string;
      rolAutorizado: RolAutorizado;
    }
  | { resultado: 'sin-cuenta' }
  | { resultado: 'sin-rol' };

const propio = (valor: unknown, nombre: string): unknown =>
  typeof valor === 'object' && valor !== null && Object.hasOwn(valor, nombre)
    ? (valor as Record<string, unknown>)[nombre]
    : undefined;

/** El atributo con ese nombre exacto (los hay con puntos) o, si no existe, la ruta «a.b.c». */
function atributo(datos: object, ruta: string): unknown {
  return propio(datos, ruta) ?? ruta.split('.').reduce<unknown>(propio, datos);
}

const texto = (valor: unknown): string | undefined =>
  typeof valor === 'string' && valor !== '' ? valor : undefined;

export function identidadDe(datos: object, reglas: ReglasDeIdentidad): Identidad {
  const usuarioInstitucional = texto(atributo(datos, reglas.atributoCuenta));
  if (!usuarioInstitucional) return { resultado: 'sin-cuenta' };

  const roles = [atributo(datos, reglas.atributoRol)].flat();
  // Con los dos roles entra como Jefe de Desarrollo: la vista y los permisos son los mismos.
  const rolAutorizado = roles.includes(reglas.valorJefe)
    ? 'Jefe de Desarrollo'
    : roles.includes(reglas.valorPmo)
      ? 'PMO'
      : undefined;
  if (!rolAutorizado) return { resultado: 'sin-rol' };

  const nombre = texto(propio(datos, 'name')) ?? usuarioInstitucional;
  return { resultado: 'autorizada', usuarioInstitucional, nombre, rolAutorizado };
}
