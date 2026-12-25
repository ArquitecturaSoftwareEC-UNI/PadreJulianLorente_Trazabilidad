// Los mensajes solo nombran tablas, campos y reglas: nunca valores de los datos (RNF-017).

/** La escritura choca con una llave única o una regla de la base: el lote no se guarda. */
export class ErrorConflictoConsolidacion extends Error {
  constructor(tabla: string, regla?: string) {
    super(`Conflicto al guardar en «${tabla}»${regla ? ` (${regla})` : ''}: no se aplicó el cambio`);
    this.name = 'ErrorConflictoConsolidacion';
  }
}

/** Se referencia un código de negocio que no está guardado. */
export class ErrorReferenciaInexistente extends Error {
  constructor(tabla: string, campos: readonly string[] = []) {
    const detalle = campos.length ? ` (${campos.join(', ')})` : '';
    super(`«${tabla}» referencia un registro que no existe${detalle}`);
    this.name = 'ErrorReferenciaInexistente';
  }
}
