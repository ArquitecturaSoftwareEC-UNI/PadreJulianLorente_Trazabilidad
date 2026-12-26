// Solo para pruebas: no enmascara nada. Ningún módulo de la aplicación puede enlazarlo (prueba de arquitectura).
import type { IServicioPrivacidad, ResultadoPrivacidad } from './privacidad.puerto';

export class PrivacidadSimulada implements IServicioPrivacidad {
  private garantiza = true;

  noGarantizar(): void {
    this.garantiza = false;
  }

  enmascarar(textos: string[]): Promise<ResultadoPrivacidad> {
    if (!this.garantiza) return Promise.resolve({ garantizado: false });
    return Promise.resolve({ garantizado: true, textos: [...textos], enmascarados: 0 });
  }
}
