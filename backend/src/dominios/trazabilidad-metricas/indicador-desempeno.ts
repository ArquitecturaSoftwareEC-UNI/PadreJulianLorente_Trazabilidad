import type { ReporteCalidad } from '../ejecucion-tecnica/reporte-calidad';
import type { RetornoFallo } from './retorno-fallo';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosIndicadorDesempeno {
  codigoIndicador: string;
  huellaInmutable12Meses?: string;
  retornos?: RetornoFallo[];
  reportesCalidad?: ReporteCalidad[];
}

/** Resultado de eficiencia con el rastro inmutable de entradas, pesos y fórmula. */
export class IndicadorDesempeno {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _puntajeEficiencia?: number;

  constructor(private readonly datos: DatosIndicadorDesempeno) {}

  get codigoIndicador(): string {
    return this.datos.codigoIndicador;
  }

  get pesoAvanceReal(): number {
    return 70;
  }

  get pesoCalidadTecnica(): number {
    return 30;
  }

  get puntajeEficiencia(): number | undefined {
    return this._puntajeEficiencia;
  }

  get huellaInmutable12Meses(): string | undefined {
    return this.datos.huellaInmutable12Meses;
  }

  get retornos(): RetornoFallo[] {
    return this.datos.retornos ?? [];
  }

  get reportesCalidad(): ReporteCalidad[] {
    return this.datos.reportesCalidad ?? [];
  }

  calcularEficiencia7030(): number {
    throw new ErrorOperacionNoImplementada('IndicadorDesempeno', 'calcularEficiencia7030');
  }

  async sellarRastroInmutable(): Promise<boolean> {
    throw new ErrorOperacionNoImplementada('IndicadorDesempeno', 'sellarRastroInmutable');
  }
}
