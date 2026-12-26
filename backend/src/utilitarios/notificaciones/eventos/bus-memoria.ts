// Sustituto del bus, sin Valkey: cada suscripción hace de instancia. Para pruebas y para trabajar sin «012».
import {
  type IBusEventosDominio,
  INTENTOS_DE_ALERTAS,
  type ManejadorDeCiclo,
  type Suscriptor,
} from './bus.puerto';
import { type CicloConsolidadoEvento, soloElAviso } from './ciclo-consolidado';

interface DeTablero {
  manejador: ManejadorDeCiclo;
  alRecuperar?: () => Promise<void>;
}

/** Entrega una copia a un suscriptor; su fallo no sale de aquí. */
async function entregar(manejador: ManejadorDeCiclo, aviso: CicloConsolidadoEvento, intentos: number) {
  await Promise.resolve(); // Quien publica no espera al suscriptor.
  for (let intento = 1; intento <= intentos; intento += 1) {
    try {
      return await manejador(soloElAviso(aviso));
    } catch {
      // Se reintenta; el aviso se descarta al agotar los intentos.
    }
  }
}

export class BusEnMemoria implements IBusEventosDominio {
  private readonly deAlertas: ManejadorDeCiclo[] = [];
  private readonly deTablero: DeTablero[] = [];
  private readonly pendientes: CicloConsolidadoEvento[] = [];
  private turno = 0;

  publicar(evento: CicloConsolidadoEvento): Promise<boolean> {
    const aviso = soloElAviso(evento);
    for (const { manejador } of this.deTablero) void entregar(manejador, aviso, 1);
    this.pendientes.push(aviso);
    this.repartir();
    return Promise.resolve(true);
  }

  suscribir(suscriptor: Suscriptor, manejador: ManejadorDeCiclo, alRecuperar?: () => Promise<void>): void {
    if (suscriptor === 'tablero') {
      this.deTablero.push({ manejador, alRecuperar });
      return;
    }
    this.deAlertas.push(manejador);
    this.repartir();
  }

  /** Solo para pruebas: como si la difusión se hubiera cortado y vuelto. */
  async recuperarDifusion(): Promise<void> {
    await Promise.allSettled(this.deTablero.map(async ({ alRecuperar }) => alRecuperar?.()));
  }

  /** Cada aviso de alertas va a uno solo, por turnos; sin nadie escuchando, espera. */
  private repartir(): void {
    if (this.deAlertas.length === 0) return;
    for (const aviso of this.pendientes.splice(0)) {
      const manejador = this.deAlertas[this.turno++ % this.deAlertas.length];
      void entregar(manejador, aviso, INTENTOS_DE_ALERTAS);
    }
  }
}
