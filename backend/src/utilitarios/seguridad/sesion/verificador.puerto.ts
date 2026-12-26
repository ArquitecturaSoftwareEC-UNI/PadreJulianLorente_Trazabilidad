/** Lo que el dominio necesita saber de una sesión (D-03: interfaz técnica). */
export interface IVerificadorSesion {
  /** «false» también si no se puede comprobar. */
  vigenteYAutorizada(): Promise<boolean>;
}
