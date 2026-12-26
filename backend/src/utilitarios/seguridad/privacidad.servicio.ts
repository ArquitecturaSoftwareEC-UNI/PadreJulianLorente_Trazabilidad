// Compuerta de privacidad (specs/004-acceso-privacidad/contracts/privacidad.md): depura y verifica su propia salida.
// Ante cualquier duda no garantiza y no devuelve ningún texto, para que el lote se aborte (CU-01 «3a»).
import type { IServicioPrivacidad, ResultadoPrivacidad } from './privacidad.puerto';
import { depurar, tieneDatosPersonales } from './privacidad.reglas';

export class ServicioPrivacidad implements IServicioPrivacidad {
  constructor(private readonly reglas = { depurar, tieneDatosPersonales }) {}

  enmascarar(textos: string[]): Promise<ResultadoPrivacidad> {
    return Promise.resolve(this.revisar(textos));
  }

  private revisar(textos: string[]): ResultadoPrivacidad {
    try {
      let enmascarados = 0;
      const salida: string[] = [];
      for (const entrada of textos) {
        if (typeof entrada !== 'string') return { garantizado: false };
        const { texto, ocultados } = this.reglas.depurar(entrada);
        if (this.reglas.tieneDatosPersonales(texto)) return { garantizado: false };
        salida.push(texto);
        enmascarados += ocultados;
      }
      return { garantizado: true, textos: salida, enmascarados };
    } catch {
      // Sin registrar el error: su mensaje podría llevar el texto.
      return { garantizado: false };
    }
  }
}
