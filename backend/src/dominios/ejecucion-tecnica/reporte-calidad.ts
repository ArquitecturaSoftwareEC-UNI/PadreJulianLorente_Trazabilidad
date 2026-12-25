import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosReporteCalidad {
  codigoAnalisis: string;
  bugsCriticosAbiertos: number;
  vulnerabilidadesAbiertas: number;
  fechaInspeccion: Date;
}

/** Informe de inspección continua leído de SonarQube. */
export class ReporteCalidad {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _puntosPenalizacion?: number;

  constructor(private readonly datos: DatosReporteCalidad) {}

  get codigoAnalisis(): string {
    return this.datos.codigoAnalisis;
  }

  get bugsCriticosAbiertos(): number {
    return this.datos.bugsCriticosAbiertos;
  }

  get vulnerabilidadesAbiertas(): number {
    return this.datos.vulnerabilidadesAbiertas;
  }

  get fechaInspeccion(): Date {
    return this.datos.fechaInspeccion;
  }

  get puntosPenalizacion(): number | undefined {
    return this._puntosPenalizacion;
  }

  calcularPenalizacionCalidad(): number {
    throw new ErrorOperacionNoImplementada('ReporteCalidad', 'calcularPenalizacionCalidad');
  }

  verificarCompuertaCalidad(): boolean {
    throw new ErrorOperacionNoImplementada('ReporteCalidad', 'verificarCompuertaCalidad');
  }
}
