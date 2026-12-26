import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import Redis, { type RedisOptions } from 'ioredis';
import type { ConfiguracionEntorno } from '../proveedores-externos/configuracion';
import { CONFIGURACION } from '../proveedores-externos/proveedores-externos.modulo';

const ESPERA_AL_CERRAR_MS = 1000;

/**
 * Conexiones a Valkey, una por uso: la difusión y las colas no comparten la suya. Salvo que se pida otra cosa, cada una
 * conecta con su primera orden, así los procesos arrancan sin colas, y todas se cierran al apagar, después de quienes
 * las usan.
 */
@Injectable()
export class ConexionesValkey implements OnApplicationShutdown {
  private readonly abiertas = new Map<string, Redis>();
  private readonly registro = new Logger('Colas');

  constructor(@Inject(CONFIGURACION) private readonly configuracion: ConfiguracionEntorno) {}

  /** La conexión de «uso»; la misma si ya se pidió (las opciones valen la primera vez). */
  para(uso: string, opciones: RedisOptions = {}): Redis {
    let conexion = this.abiertas.get(uso);
    if (!conexion) {
      conexion = new Redis(this.configuracion.URL_COLAS, { lazyConnect: true, ...opciones });
      this.avisarCaidas(conexion, uso);
      this.abiertas.set(uso, conexion);
    }
    return conexion;
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all([...this.abiertas.values()].map((conexion) => this.cerrar(conexion)));
    this.abiertas.clear();
  }

  /** Un aviso por caída, sin el detalle del error: podría llevar la dirección o la clave. */
  private avisarCaidas(conexion: Redis, uso: string): void {
    let avisado = false;
    conexion.on('error', () => {
      if (!avisado) this.registro.warn(`Sin conexión con las colas (${uso})`);
      avisado = true;
    });
    conexion.on('ready', () => {
      avisado = false;
    });
  }

  /** «quit» sin conexión esperaría indefinidamente: solo se usa con la conexión lista, y con límite. */
  private async cerrar(conexion: Redis): Promise<void> {
    if (conexion.status === 'ready') {
      let limite: NodeJS.Timeout | undefined;
      await Promise.race([
        conexion.quit().catch(() => undefined),
        new Promise((resolve) => {
          limite = setTimeout(resolve, ESPERA_AL_CERRAR_MS);
        }),
      ]);
      clearTimeout(limite);
    }
    // Entre reintentos, «disconnect» solo cancela el temporizador y deja las órdenes en cola sin respuesta. Con un
    // intento en curso sí las rechaza y la conexión termina.
    if (conexion.status === 'reconnecting') void conexion.connect().catch(() => undefined);
    conexion.disconnect();
  }
}
