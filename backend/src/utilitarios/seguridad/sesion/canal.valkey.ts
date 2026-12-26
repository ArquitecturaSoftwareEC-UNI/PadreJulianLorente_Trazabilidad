import type { Redis } from 'ioredis';
import type { ConexionesValkey } from '../../../plataformas/valkey-redis/conexiones';
import type { ICanalDeCierres } from './canal.puerto';

const CANAL = 'sesiones:cerradas';

export class CanalDeCierresValkey implements ICanalDeCierres {
  private escuchas = false;

  constructor(private readonly conexiones: ConexionesValkey) {}

  async publicar(referencia: string): Promise<void> {
    await this.conexiones
      .para('sesiones', { maxRetriesPerRequest: 1, commandTimeout: 1000 })
      .publish(CANAL, referencia);
  }

  async suscribir(alCerrar: (referencia: string) => void, alRecuperar: () => void): Promise<void> {
    const escucha: Redis = this.conexiones.para('sesiones-escucha', { maxRetriesPerRequest: 1 });
    if (!this.escuchas) {
      this.escuchas = true;
      this.atender(escucha, alCerrar, alRecuperar);
    }
    await escucha.subscribe(CANAL);
  }

  /** Una sola vez, aunque la suscripción falle y se reintente. */
  private atender(escucha: Redis, alCerrar: (referencia: string) => void, alRecuperar: () => void): void {
    let perdida = false;
    escucha.on('close', () => {
      perdida = true;
    });
    escucha.on('ready', () => {
      if (!perdida) return;
      perdida = false;
      // Se avisa con la suscripción ya confirmada.
      void escucha.subscribe(CANAL).then(alRecuperar, () => undefined);
    });
    escucha.on('message', (_, referencia) => alCerrar(referencia));
  }
}
