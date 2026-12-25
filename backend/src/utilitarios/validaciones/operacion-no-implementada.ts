/** Falla explícita de una operación declarada que todavía no implementa su spec; nunca devuelve un valor. */
export class ErrorOperacionNoImplementada extends Error {
  constructor(
    readonly clase: string,
    readonly operacion: string,
  ) {
    super(`Operación no implementada: ${clase}.${operacion}()`);
    this.name = 'ErrorOperacionNoImplementada';
  }
}
