import type { Archivo } from '../../utilitarios/reportes/archivo';
import type { IndicadorDesempeno } from '../trazabilidad-metricas/indicador-desempeno';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosReporteTrimestral {
  codigoInforme: string;
  periodoTrimestre: string;
  totalProyectosPOA_REQ_INITI: number;
  totalIncidentesGLPI: number;
  indicadores?: IndicadorDesempeno[];
}

/** Informe ejecutivo consolidado de cada trimestre. */
export class ReporteTrimestral {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _certificacionesATiempoVsAtrasadas?: string;

  constructor(private readonly datos: DatosReporteTrimestral) {}

  get codigoInforme(): string {
    return this.datos.codigoInforme;
  }

  get periodoTrimestre(): string {
    return this.datos.periodoTrimestre;
  }

  get totalProyectosPOA_REQ_INITI(): number {
    return this.datos.totalProyectosPOA_REQ_INITI;
  }

  get totalIncidentesGLPI(): number {
    return this.datos.totalIncidentesGLPI;
  }

  get certificacionesATiempoVsAtrasadas(): string | undefined {
    return this._certificacionesATiempoVsAtrasadas;
  }

  get indicadores(): IndicadorDesempeno[] {
    return this.datos.indicadores ?? [];
  }

  async consolidarMetricasTrimestre(): Promise<ReporteTrimestral> {
    throw new ErrorOperacionNoImplementada('ReporteTrimestral', 'consolidarMetricasTrimestre');
  }

  async exportarInformeEjecutivo(): Promise<Archivo> {
    throw new ErrorOperacionNoImplementada('ReporteTrimestral', 'exportarInformeEjecutivo');
  }
}
