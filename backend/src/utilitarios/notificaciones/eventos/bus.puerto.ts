import type { CicloConsolidadoEvento } from './ciclo-consolidado';

/** «alertas» se consume en el worker (una sola instancia); «tablero», en la API (todas). */
export type Suscriptor = 'alertas' | 'tablero';

export type ManejadorDeCiclo = (evento: CicloConsolidadoEvento) => Promise<void>;

export const INTENTOS_DE_ALERTAS = 3;

export interface IBusEventosDominio {
  /** Nunca rechaza ni tarda más de 2 s; «false» si falló alguna de las dos entregas. Se llama después de consolidar. */
  publicar(evento: CicloConsolidadoEvento): Promise<boolean>;
  /** «alRecuperar» avisa que se perdió la conexión y ya volvió: pudo haber avisos de tablero sin recibir. */
  suscribir(suscriptor: Suscriptor, manejador: ManejadorDeCiclo, alRecuperar?: () => Promise<void>): void;
}
export const IBusEventosDominio = Symbol('IBusEventosDominio');
