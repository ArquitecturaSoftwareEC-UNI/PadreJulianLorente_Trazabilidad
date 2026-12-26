// El aviso de cierre entre instancias, en memoria: quien lo comparta hace de varias instancias.
import type { ICanalDeCierres } from '../../../../../src/utilitarios/seguridad/sesion/canal.puerto';

export class CanalDeCierresMemoria implements ICanalDeCierres {
  readonly publicados: string[] = [];
  suscripciones = 0;
  private readonly oyentes: { alCerrar: (referencia: string) => void; alRecuperar: () => void }[] = [];

  publicar(referencia: string): Promise<void> {
    this.publicados.push(referencia);
    for (const { alCerrar } of this.oyentes) alCerrar(referencia);
    return Promise.resolve();
  }

  suscribir(alCerrar: (referencia: string) => void, alRecuperar: () => void): Promise<void> {
    this.suscripciones += 1;
    this.oyentes.push({ alCerrar, alRecuperar });
    return Promise.resolve();
  }

  /** La suscripción se perdió y volvió: lo publicado entretanto no llegó. */
  recuperar(): void {
    for (const { alRecuperar } of this.oyentes) alRecuperar();
  }
}
