// Las respuestas en curso de cada sesión en esta instancia, para cortarlas al cerrar o vencer (research R-04,
// RNF-011). Se destruyen y no solo se terminan: con conexiones persistentes, un flujo de eventos seguiría vivo.
import type { ServerResponse } from 'node:http';
import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { IAlmacenSesiones, venceEn } from './almacen.puerto';
import { ICanalDeCierres } from './canal.puerto';

interface Abiertas {
  respuestas: Set<ServerResponse>;
  temporizador?: NodeJS.Timeout;
}

@Injectable()
export class ConexionesAbiertas implements OnModuleDestroy {
  private readonly registro = new Logger('Sesiones');
  private readonly porSesion = new Map<string, Abiertas>();
  private suscripcion?: Promise<void>;

  constructor(
    @Inject(IAlmacenSesiones) private readonly almacen: IAlmacenSesiones,
    @Inject(ICanalDeCierres) private readonly canal: ICanalDeCierres,
  ) {}

  /**
   * Se anota ANTES de leer la sesión: así un cierre que ocurra después de la lectura ya encuentra la respuesta. Termina
   * cuando la instancia escucha los cierres de las demás; si no puede, rechaza.
   */
  async anotar(referencia: string, respuesta: ServerResponse): Promise<void> {
    if (respuesta.destroyed) return;
    const abiertas = this.porSesion.get(referencia) ?? { respuestas: new Set<ServerResponse>() };
    this.porSesion.set(referencia, abiertas);
    abiertas.respuestas.add(respuesta);
    respuesta.once('close', () => this.olvidar(referencia, respuesta));
    await this.escuchar();
  }

  /** Corta al vencer lo que siga abierto con esa sesión. */
  vigilar(referencia: string, vence: number): void {
    const abiertas = this.porSesion.get(referencia);
    if (!abiertas) return;
    clearTimeout(abiertas.temporizador);
    abiertas.temporizador = setTimeout(() => void this.revisar(referencia, true), vence - Date.now());
    abiertas.temporizador.unref();
  }

  /** Invalida la sesión y corta lo abierto, en todas las instancias. */
  async cerrar(referencia: string): Promise<void> {
    await this.almacen.borrar(referencia);
    this.cortar(referencia);
    await this.canal.publicar(referencia).catch(() => {
      this.registro.error('No se pudo avisar del cierre a las demás instancias');
    });
  }

  onModuleDestroy(): void {
    for (const referencia of [...this.porSesion.keys()]) this.cortar(referencia);
  }

  private escuchar(): Promise<void> {
    this.suscripcion ??= this.canal
      .suscribir(
        (referencia) => this.cortar(referencia),
        () => {
          for (const referencia of this.porSesion.keys()) void this.revisar(referencia, false);
        },
      )
      .catch((error: unknown) => {
        this.suscripcion = undefined;
        throw error;
      });
    return this.suscripcion;
  }

  /** Corta si la sesión ya no existe o no se puede comprobar; si se renovó, sigue vigilándola. */
  private async revisar(referencia: string, porVencimiento: boolean): Promise<void> {
    const datos = await this.almacen.leer(referencia).catch(() => null);
    if (datos) {
      if (porVencimiento) this.vigilar(referencia, venceEn(datos, this.almacen.limites));
      return;
    }
    if (!this.porSesion.has(referencia)) return;
    if (porVencimiento) this.registro.log('Sesión vencida: conexiones cortadas');
    this.cortar(referencia);
  }

  private cortar(referencia: string): void {
    const abiertas = this.porSesion.get(referencia);
    if (!abiertas) return;
    clearTimeout(abiertas.temporizador);
    this.porSesion.delete(referencia);
    for (const respuesta of abiertas.respuestas) respuesta.destroy();
  }

  private olvidar(referencia: string, respuesta: ServerResponse): void {
    const abiertas = this.porSesion.get(referencia);
    if (!abiertas?.respuestas.delete(respuesta) || abiertas.respuestas.size > 0) return;
    clearTimeout(abiertas.temporizador);
    this.porSesion.delete(referencia);
  }
}
