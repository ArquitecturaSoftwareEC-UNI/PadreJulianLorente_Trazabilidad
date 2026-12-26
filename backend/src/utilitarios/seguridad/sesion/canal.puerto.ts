/** Aviso de cierre entre instancias («sesiones:cerradas»). Solo lleva la huella de la sesión (FR-024). */
export interface ICanalDeCierres {
  publicar(referencia: string): Promise<void>;
  /** «alRecuperar»: la suscripción se perdió y volvió, así que pudo perderse algún aviso. */
  suscribir(alCerrar: (referencia: string) => void, alRecuperar: () => void): Promise<void>;
}
export const ICanalDeCierres = Symbol('ICanalDeCierres');
