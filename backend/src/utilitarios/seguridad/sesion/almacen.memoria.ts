// Almacén en memoria, para pruebas: con 2 instancias de API, cada una tendría sus propias sesiones.
import {
  type DatosSesion,
  type IAlmacenSesiones,
  type IngresoEnCurso,
  type LimitesSesion,
  venceEn,
  VIDA_INGRESO_MS,
} from './almacen.puerto';

export class AlmacenSesionesMemoria implements IAlmacenSesiones {
  private readonly sesiones = new Map<string, DatosSesion>();
  private readonly ingresos = new Map<string, IngresoEnCurso & { vence: number }>();

  constructor(
    readonly limites: LimitesSesion,
    private readonly ahora: () => number = Date.now,
  ) {}

  crear(referencia: string, datos: DatosSesion): Promise<void> {
    this.sesiones.set(referencia, { ...datos });
    return Promise.resolve();
  }

  leer(referencia: string): Promise<DatosSesion | null> {
    return Promise.resolve(this.vigente(referencia));
  }

  renovar(referencia: string): Promise<DatosSesion | null> {
    const datos = this.vigente(referencia);
    if (!datos) return Promise.resolve(null);
    const renovada = { ...datos, actividadEn: this.ahora() };
    this.sesiones.set(referencia, renovada);
    return Promise.resolve({ ...renovada });
  }

  borrar(referencia: string): Promise<void> {
    this.sesiones.delete(referencia);
    return Promise.resolve();
  }

  guardarIngreso(referencia: string, ingreso: IngresoEnCurso): Promise<void> {
    this.ingresos.set(referencia, { ...ingreso, vence: this.ahora() + VIDA_INGRESO_MS });
    return Promise.resolve();
  }

  consumirIngreso(referencia: string): Promise<IngresoEnCurso | null> {
    const guardado = this.ingresos.get(referencia);
    this.ingresos.delete(referencia);
    if (!guardado || guardado.vence <= this.ahora()) return Promise.resolve(null);
    const { state, nonce, verificador } = guardado;
    return Promise.resolve({ state, nonce, verificador });
  }

  private vigente(referencia: string): DatosSesion | null {
    const datos = this.sesiones.get(referencia);
    if (!datos) return null;
    if (venceEn(datos, this.limites) > this.ahora()) return { ...datos };
    this.sesiones.delete(referencia);
    return null;
  }
}
