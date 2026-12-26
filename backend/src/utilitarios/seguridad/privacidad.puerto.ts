// Enmascaramiento de datos personales antes de analizar o guardar (Principio de privacidad). Lo implementa «004».
export type ResultadoPrivacidad =
  | { garantizado: true; textos: string[]; enmascarados: number } // mismo orden que la entrada
  | { garantizado: false };

export interface IServicioPrivacidad {
  /** «textos»: todos los textos libres del lote que se vayan a analizar o guardar. */
  enmascarar(textos: string[]): Promise<ResultadoPrivacidad>;
}
export const IServicioPrivacidad = Symbol('IServicioPrivacidad');
