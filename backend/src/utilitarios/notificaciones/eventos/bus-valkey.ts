// Avisos entre procesos (ADR-003): «alertas» por una cola, que entrega a una sola instancia; «tablero» por difusión.
import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import type { ConexionesValkey } from '../../../plataformas/valkey-redis/conexiones';
import {
  type IBusEventosDominio,
  INTENTOS_DE_ALERTAS,
  type ManejadorDeCiclo,
  type Suscriptor,
} from './bus.puerto';
import { type CicloConsolidadoEvento, soloElAviso } from './ciclo-consolidado';

/** Por debajo de los 2 s que promete «publicar». */
const LIMITE_DE_ENTREGA_MS = 1500;
const LIMITE_DE_CIERRE_MS = 1000;
const ESPERA_ENTRE_INTENTOS_MS = 5000;

export interface OpcionesDelBus {
  /** Separa las claves y el canal; las pruebas usan uno propio. */
  prefijo?: string;
  esperaEntreIntentosMs?: number;
}

interface DeTablero {
  manejador: ManejadorDeCiclo;
  alRecuperar?: () => Promise<void>;
}

/** Espera «tarea» como mucho «ms»; «false» si falló o no llegó. */
async function aTiempo(tarea: () => Promise<unknown>, ms: number): Promise<boolean> {
  let limite: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      tarea().then(() => true),
      new Promise<boolean>((resolve) => {
        limite = setTimeout(resolve, ms, false);
      }),
    ]);
  } catch {
    return false;
  } finally {
    clearTimeout(limite);
  }
}

/** Resuelve cuando la conexión está lista; rechaza si no lo está dentro del límite, sin dejar oyentes. */
function esperarConexion(conexion: Redis, ms: number): Promise<void> {
  if (conexion.status === 'ready') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const lista = () => {
      clearTimeout(limite);
      resolve();
    };
    const limite = setTimeout(() => {
      conexion.off('ready', lista);
      reject(new Error('Sin conexión'));
    }, ms);
    conexion.once('ready', lista);
  });
}

/**
 * La cola y los consumidores de BullMQ solo se crean con la conexión lista. Creados antes, un primer intento fallido los
 * deja inservibles y, al cerrarlos sin servidor, BullMQ lanza un error sin capturar que tumbaría el proceso.
 */
export class BusValkey implements IBusEventosDominio, OnModuleDestroy {
  private readonly registro = new Logger('Avisos');
  private readonly prefijo: string;
  private readonly canal: string;
  private cola?: Queue;
  private escucha?: Redis;
  private readonly consumidores: Worker[] = [];
  /** Consumidores que aún esperan conexión. */
  private readonly esperas: (() => void)[] = [];
  private readonly deTablero: DeTablero[] = [];

  constructor(
    private readonly conexiones: ConexionesValkey,
    private readonly opciones: OpcionesDelBus = {},
  ) {
    this.prefijo = opciones.prefijo ?? 'trazabilidad';
    this.canal = `${this.prefijo}:tablero`;
  }

  async publicar(evento: CicloConsolidadoEvento): Promise<boolean> {
    const aviso = soloElAviso(evento);
    const entregas = await Promise.all([
      this.entregar('alertas', async () => (await this.colaDeAlertas()).add('ciclo', aviso)),
      this.entregar('tablero', () =>
        this.conexiones
          .para('avisos-difusion', { maxRetriesPerRequest: 1 })
          .publish(this.canal, JSON.stringify(aviso)),
      ),
    ]);
    return entregas.every(Boolean);
  }

  suscribir(suscriptor: Suscriptor, manejador: ManejadorDeCiclo, alRecuperar?: () => Promise<void>): void {
    if (suscriptor === 'alertas') {
      this.consumir(manejador);
      return;
    }
    this.deTablero.push({ manejador, alRecuperar });
    this.escuchar();
  }

  /** Deja de recibir; las conexiones las cierra «ConexionesValkey» después. */
  async onModuleDestroy(): Promise<void> {
    this.deTablero.length = 0;
    this.esperas.splice(0).forEach((cancelar) => cancelar());
    await Promise.all(
      this.consumidores.splice(0).map(async (consumidor) => {
        const cerrado = await aTiempo(() => consumidor.close(), LIMITE_DE_CIERRE_MS);
        // Sin servidor, «close» puede no terminar: se corta su conexión.
        if (!cerrado) await aTiempo(() => consumidor.disconnect(), LIMITE_DE_CIERRE_MS);
      }),
    );
    const cola = this.cola;
    if (cola) await aTiempo(() => cola.close(), LIMITE_DE_CIERRE_MS);
    this.cola = undefined;
  }

  private async entregar(destino: Suscriptor, tarea: () => Promise<unknown>): Promise<boolean> {
    const entregado = await aTiempo(tarea, LIMITE_DE_ENTREGA_MS);
    if (!entregado) this.registro.warn(`No se pudo avisar a «${destino}»`);
    return entregado;
  }

  private async colaDeAlertas(): Promise<Queue> {
    const conexion = this.conexiones.para('avisos-cola', { lazyConnect: false, maxRetriesPerRequest: 1 });
    await esperarConexion(conexion, LIMITE_DE_ENTREGA_MS);
    if (!this.cola) {
      this.cola = new Queue('alertas', {
        connection: conexion,
        prefix: this.prefijo,
        defaultJobOptions: {
          attempts: INTENTOS_DE_ALERTAS,
          backoff: { type: 'fixed', delay: this.opciones.esperaEntreIntentosMs ?? ESPERA_ENTRE_INTENTOS_MS },
          removeOnComplete: true,
          removeOnFail: 100,
        },
      });
      // Las caídas ya las avisa la conexión.
      this.cola.on('error', () => undefined);
    }
    return this.cola;
  }

  private consumir(manejador: ManejadorDeCiclo): void {
    const conexion = this.conexiones.para('avisos-consumo', {
      lazyConnect: false,
      maxRetriesPerRequest: null,
    });
    const arrancar = () => {
      // BullMQ guarda en Valkey el mensaje y la traza de lo que se lance: se cambia por un error sin datos (FR-012).
      const atender = async ({ data }: { data: CicloConsolidadoEvento }) => {
        try {
          await manejador(data);
        } catch {
          throw new Error('Falló la atención del aviso');
        }
      };
      const consumidor = new Worker<CicloConsolidadoEvento>('alertas', atender, {
        connection: conexion,
        prefix: this.prefijo,
      });
      consumidor.on('error', () => undefined);
      consumidor.on('failed', () => this.registro.warn('Falló la atención de un aviso de alertas'));
      this.consumidores.push(consumidor);
    };
    if (conexion.status === 'ready') {
      arrancar();
      return;
    }
    conexion.once('ready', arrancar);
    this.esperas.push(() => conexion.off('ready', arrancar));
  }

  private escuchar(): void {
    if (this.escucha) return;
    const escucha = this.conexiones.para('avisos-escucha', { maxRetriesPerRequest: null });
    this.escucha = escucha;
    let perdida = false;
    escucha.on('close', () => {
      perdida = true;
    });
    escucha.on('ready', () => {
      if (!perdida) return;
      perdida = false;
      // Se avisa con la suscripción ya confirmada.
      void this.suscribirCanal(escucha).then(() =>
        Promise.allSettled(this.deTablero.map(async ({ alRecuperar }) => alRecuperar?.())),
      );
    });
    escucha.on('message', (_, mensaje) => this.repartir(mensaje));
    void this.suscribirCanal(escucha);
  }

  private async suscribirCanal(escucha: Redis): Promise<void> {
    await escucha.subscribe(this.canal).catch(() => undefined);
  }

  private repartir(mensaje: string): void {
    for (const { manejador } of this.deTablero) {
      void Promise.resolve()
        .then(() => manejador(soloElAviso(JSON.parse(mensaje) as CicloConsolidadoEvento)))
        .catch(() => this.registro.warn('Falló la atención de un aviso de tablero'));
    }
  }
}
