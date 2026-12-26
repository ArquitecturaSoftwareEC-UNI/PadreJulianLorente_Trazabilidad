// Sesiones en Valkey, compartidas por las instancias de la API (specs/004-acceso-privacidad, research R-02).
import type { ConexionesValkey } from '../../../plataformas/valkey-redis/conexiones';
import {
  type DatosSesion,
  type IAlmacenSesiones,
  type IngresoEnCurso,
  type LimitesSesion,
  venceEn,
  VIDA_INGRESO_MS,
} from './almacen.puerto';

/** Sin respuesta en este tiempo no se puede comprobar la sesión: no se entregan datos. */
const LIMITE_DE_ORDEN_MS = 1000;

export class AlmacenSesionesValkey implements IAlmacenSesiones {
  constructor(
    private readonly conexiones: ConexionesValkey,
    readonly limites: LimitesSesion,
    private readonly ahora: () => number = Date.now,
    /** Separa las llaves; las pruebas usan uno propio. */
    private readonly prefijo = '',
  ) {}

  async crear(referencia: string, datos: DatosSesion): Promise<void> {
    const restante = venceEn(datos, this.limites) - this.ahora();
    if (restante <= 0) return;
    await this.conexion.set(this.sesion(referencia), JSON.stringify(datos), 'PX', restante);
  }

  async leer(referencia: string): Promise<DatosSesion | null> {
    const guardada = await this.conexion.get(this.sesion(referencia));
    if (guardada === null) return null;
    const datos = JSON.parse(guardada) as DatosSesion;
    // La caducidad de Valkey ya la borra; se comprueba además con el reloj de la aplicación.
    return venceEn(datos, this.limites) > this.ahora() ? datos : null;
  }

  async renovar(referencia: string): Promise<DatosSesion | null> {
    const datos = await this.leer(referencia);
    if (!datos) return null;
    const renovada = { ...datos, actividadEn: this.ahora() };
    const restante = venceEn(renovada, this.limites) - this.ahora();
    // «XX»: solo si sigue existiendo, así una sesión cerrada entre la lectura y la escritura no revive.
    const escrita = await this.conexion.set(
      this.sesion(referencia),
      JSON.stringify(renovada),
      'PX',
      restante,
      'XX',
    );
    return escrita === 'OK' ? renovada : null;
  }

  async borrar(referencia: string): Promise<void> {
    await this.conexion.del(this.sesion(referencia));
  }

  async guardarIngreso(referencia: string, ingreso: IngresoEnCurso): Promise<void> {
    const vence = this.ahora() + VIDA_INGRESO_MS;
    await this.conexion.set(
      this.ingreso(referencia),
      JSON.stringify({ ...ingreso, vence }),
      'PX',
      VIDA_INGRESO_MS,
    );
  }

  async consumirIngreso(referencia: string): Promise<IngresoEnCurso | null> {
    // Una sola orden: dos retornos simultáneos no pueden usar el mismo ingreso.
    const guardado = await this.conexion.getdel(this.ingreso(referencia));
    if (guardado === null) return null;
    const { state, nonce, verificador, vence } = JSON.parse(guardado) as IngresoEnCurso & { vence: number };
    return vence > this.ahora() ? { state, nonce, verificador } : null;
  }

  private get conexion() {
    return this.conexiones.para('sesiones', { maxRetriesPerRequest: 1, commandTimeout: LIMITE_DE_ORDEN_MS });
  }

  private sesion(referencia: string): string {
    return `${this.prefijo}sesion:${referencia}`;
  }

  private ingreso(referencia: string): string {
    return `${this.prefijo}ingreso:${referencia}`;
  }
}
