// La sesión de quien hace una petición, tal como la recibe una ruta protegida (contracts/acceso.md).
import { ROLES_AUTORIZADOS } from '../../contratos/sesion';
import { type DatosSesion, type IAlmacenSesiones, venceEn } from './almacen.puerto';
import type { IVerificadorSesion } from './verificador.puerto';

export const rolAutorizado = (rol: string): boolean => (ROLES_AUTORIZADOS as readonly string[]).includes(rol);

export class SesionDeGestion implements IVerificadorSesion {
  constructor(
    private readonly almacen: IAlmacenSesiones,
    /** Huella de la sesión: no sirve para suplantarla. */
    readonly referencia: string,
    private readonly datos: DatosSesion,
  ) {}

  get usuarioInstitucional(): string {
    return this.datos.usuarioInstitucional;
  }

  get nombre(): string {
    return this.datos.nombre;
  }

  get rolAutorizado(): string {
    return this.datos.rolAutorizado;
  }

  get venceEn(): Date {
    return new Date(venceEn(this.datos, this.almacen.limites));
  }

  /** Vuelve a comprobarlo: pudo cerrarse o vencer desde que llegó la petición. */
  async vigenteYAutorizada(): Promise<boolean> {
    try {
      const actual = await this.almacen.leer(this.referencia);
      return actual !== null && rolAutorizado(actual.rolAutorizado);
    } catch {
      return false;
    }
  }
}
